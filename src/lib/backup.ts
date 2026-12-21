import * as tar from "tar";
import fs from "node:fs";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import Sqlite from "better-sqlite3";
import z from "zod";

const RAILWAY_DATA_DIR = "/app/data";
const DB_NAME = "achievements.db";

const app_data = process.env.DATA_DIR ?? RAILWAY_DATA_DIR;

const Env = z.object({
	AWS_DEFAULT_REGION: z.string().min(1),
	BACKUP_R2_URL: z.url(),
	AWS_ACCESS_KEY_ID: z.string().min(1),
	AWS_SECRET_ACCESS_KEY: z.string().min(1),
	BACKUP_BUCKET_NAME: z.string().min(1),
});

const {
	AWS_DEFAULT_REGION,
	BACKUP_R2_URL,
	AWS_ACCESS_KEY_ID,
	AWS_SECRET_ACCESS_KEY,
	BACKUP_BUCKET_NAME,
} = Env.parse(process.env);

const s3 = new S3Client({
	region: AWS_DEFAULT_REGION,
	endpoint: BACKUP_R2_URL,
	credentials: {
		accessKeyId: AWS_ACCESS_KEY_ID,
		secretAccessKey: AWS_SECRET_ACCESS_KEY,
	},
});

const HOUR = 60 * 60 * 1000;

export async function scheduleBackups() {
    // don't schedule backups in development mode to avoid unnecessary S3 usage and dev data being uploaded
    if (process.env.NODE_ENV !== "production") return;
	try {
		await backupIfDue();
	} catch (err) {
		console.error("Backup failed:", err);
	} finally {
		setTimeout(scheduleBackups, HOUR);
	}
}

async function backupIfDue() {
	const { Contents = [] } = await s3.send(
		new ListObjectsV2Command({
			Bucket: BACKUP_BUCKET_NAME,
			Prefix: "backup-",
		}),
	);
	const latest = Math.max(
		0,
		...Contents.map((o) => o.LastModified?.getTime() ?? 0),
	);
	if (Date.now() - latest > 24 * HOUR) {
		await backup();
	}
}

async function backup() {
	// throw if the required environment variables are not set
	const env = Env.parse(process.env);

	const backup_datetime = new Date().toISOString();
	const backup_dir = `/tmp/backup-${backup_datetime}`;
	const staging_dir = `${backup_dir}/files`;
	const tarball_name = `backup-${backup_datetime}.tar.gz`;
	const tarball = `${backup_dir}/${tarball_name}`;

	try {
		fs.cpSync(app_data, staging_dir, {
			recursive: true,
			filter: (src) => !/\.db(-wal|-shm)?$/.test(src),
		});
		await backup_sqlite(staging_dir);
		await make_tarball(staging_dir, tarball);
		await upload_backup(backup_dir, tarball_name);
	} finally {
		cleanup(backup_dir);
	}
}

async function backup_sqlite(staging_dir: string) {
	const db = new Sqlite(`${app_data}/${DB_NAME}`, {
		readonly: true,
		fileMustExist: true,
	});
	try {
		// sqlite backup command copies atomically
		await db.backup(`${staging_dir}/${DB_NAME}`);
	} finally {
		db.close();
	}
}

async function make_tarball(staging_dir: string, tarball: string) {
	// create a tarball of the backup directory
	await tar
		.create(
			{
				gzip: true,
				file: tarball,
				cwd: staging_dir,
			},
			["."],
		)
		.then((_) => console.log(`Backup created at ${tarball}`));
}

async function upload_backup(backup_dir: string, tarball_name: string) {
	const upload = new Upload({
		client: s3,
		params: {
			Bucket: BACKUP_BUCKET_NAME,
			Key: tarball_name,
			Body: fs.createReadStream(`${backup_dir}/${tarball_name}`),
			ContentType: "application/gzip",
		},
	});
	await upload.done();

	console.log(`Backup uploaded to ${BACKUP_BUCKET_NAME}/${tarball_name}`);
}

function cleanup(backup_dir: string) {
	fs.rmSync(backup_dir, { recursive: true, force: true });
}

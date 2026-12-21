import fs from "node:fs";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import Sqlite from "better-sqlite3";
import * as tar from "tar";
import { env } from "@/env";

const RAILWAY_DATA_DIR = "/app/data";
const DB_NAME = "achievements.db";

const app_data = process.env.DATA_DIR ?? RAILWAY_DATA_DIR;


function getStorage() {
	const s3 = new S3Client({
		region: env.AWS_DEFAULT_REGION!,
		endpoint: env.BACKUP_ENDPOINT_URL!,
		credentials: {
			accessKeyId: env.AWS_ACCESS_KEY_ID!,
			secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
		},
	});

	return { s3, bucket: env.BACKUP_BUCKET_NAME };
}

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
	const { s3, bucket } = getStorage();
	const { Contents = [] } = await s3.send(
		new ListObjectsV2Command({
			Bucket: bucket,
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
	const backup_datetime = new Date().toISOString();
	const backup_dir = `/tmp/backup-${backup_datetime}`;
	const staging_dir = `${backup_dir}/files`;
	const tarball_name = `backup-${backup_datetime}.tar.gz`;
	const tarball = `${backup_dir}/${tarball_name}`;

	try {
		fs.cpSync(app_data, staging_dir, {
			recursive: true,
			filter: (src) => !/\.db($|[-.])|\.tmp$/.test(src),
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
	const { s3, bucket } = getStorage();

	const upload = new Upload({
		client: s3,
		params: {
			Bucket: bucket,
			Key: tarball_name,
			Body: fs.createReadStream(`${backup_dir}/${tarball_name}`),
			ContentType: "application/gzip",
		},
	});
	await upload.done();

	console.log(`Backup uploaded to ${bucket}/${tarball_name}`);
}

function cleanup(backup_dir: string) {
	fs.rmSync(backup_dir, { recursive: true, force: true });
}

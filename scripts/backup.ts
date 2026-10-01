import tar from "tar";
import sqlite from "node:sqlite";
import fs from "node:fs";
import { S3Client } from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";

const RAILWAY_DATA_DIR = "/app/data";
const DB_NAME = "achievements.db";

const app_data = process.env.DATA_DIR ?? RAILWAY_DATA_DIR;
const backup_datetime = new Date().toISOString();
const backup_dir = `/tmp/backup-${backup_datetime}`;
const tarball = `backup-${backup_datetime}.tar.gz`;

const s3 = new S3Client({
    region: process.env.AWS_DEFAULT_REGION,
    endpoint: process.env.BACKUP_R2_URL,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});

export async function backup() {
    try {
        fs.cpSync(app_data, backup_dir, {
            recursive: true,
            filter: (src) => !/\.db(-wal|-shm)?$/.test(src),
        });
        await backup_sqlite();
        await make_tarball();
        await upload_backup();
    } catch (err) {
        console.error("Error during backup:", err);
    } finally {
        cleanup();
    }
}

async function backup_sqlite() {
    const db = new sqlite.DatabaseSync(`${app_data}/${DB_NAME}`);
    try {
        // sqlite backup command copies atomically
        await sqlite.backup(db, `${backup_dir}/${DB_NAME}`);
    } finally {
        db.close();
    }
}

async function make_tarball() {
    // create a tarball of the backup directory
    await tar
        .create(
            {
                gzip: true,
                file: `/tmp/${tarball}`,
                cwd: backup_dir
            },
            ["."],
        )
        .then((_) => console.log(`Backup created at ${backup_dir}/${tarball}`));
}

async function upload_backup() {
    const upload = new Upload({
        client: s3,
        params: {
            Bucket: process.env.BACKUP_BUCKET_NAME,
            Key: tarball,
            Body: fs.createReadStream(`${backup_dir}/${tarball}`),
            ContentType: "application/gzip",
        },
    });
    await upload.done();

    console.log(
        `Backup uploaded to ${process.env.BACKUP_BUCKET_NAME}/${tarball}`,
    );
}

function cleanup() {
    fs.rmdirSync(backup_dir, { recursive: true });
    fs.rmdirSync(`${backup_dir}/${tarball}`, { recursive: true });
}

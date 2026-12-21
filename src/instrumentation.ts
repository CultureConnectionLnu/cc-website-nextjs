import { scheduleBackups } from "./lib/backup";

export async function register() {
	scheduleBackups();
}

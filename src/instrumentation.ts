export async function register() {
	if (process.env.NEXT_RUNTIME === "nodejs") {
		const { scheduleBackups } = await import("./lib/backup");
		void scheduleBackups();
	}
}

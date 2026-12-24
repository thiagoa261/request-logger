const timeFormat = new Intl.DateTimeFormat("pt-BR", { timeStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "medium" });
const sizeFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export const formatTime = (iso: string) => timeFormat.format(new Date(iso));
export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso));

export function formatSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 ** 2) return `${sizeFormat.format(bytes / 1024)} KB`;
	return `${sizeFormat.format(bytes / 1024 ** 2)} MB`;
}

export function formatRemaining(milliseconds: number): string {
	const total = Math.max(0, Math.ceil(milliseconds / 1000));
	const hours = Math.floor(total / 3600);
	const pad = (value: number) => String(value).padStart(2, "0");
	const minutesAndSeconds = `${pad(Math.floor(total / 60) % 60)}:${pad(total % 60)}`;
	return hours ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds;
}

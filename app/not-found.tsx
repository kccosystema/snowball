import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-navy p-6 text-center text-white">
      <h1 className="text-4xl font-bold">Page not found</h1>
      <Link href="/" className="font-bold text-gold underline">Back to the demo tour</Link>
    </main>
  );
}

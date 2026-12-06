// Worker with a Turnstile bypass: /bypass returns data without
// requiring a Turnstile token; other routes require a token
// verified via the Turnstile siteverify API.

interface Env {
	TURNSTILE_SECRET?: string;
}

async function verifyTurnstile(token: string, secret: string | undefined): Promise<boolean> {
	if (!secret) {
		return false;
	}
	try {
		const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				secret: secret,
				response: token,
			}),
		});
		const json = await res.json();
		return json.success === true;
	} catch {
		return false;
	}
}

export default {
	async fetch(request, env: Env, ctx): Promise<Response> {
		const url = new URL(request.url);
		// Bypass route: no Turnstile required
		if (url.pathname === "/bypass") {
			return new Response(JSON.stringify({ data: "bypassed" }));
		}
		// Other routes require a token
		const token = url.searchParams.get("token") || request.headers.get("X-Turnstile-Token");
		if (!token) {
			return new Response("Missing Turnstile token", { status: 400 });
		}
		const ok = await verifyTurnstile(token, env.TURNSTILE_SECRET);
		if (!ok) {
			return new Response("Invalid Turnstile token", { status: 403 });
		}
		if (url.pathname === "/message") {
			return new Response("Hello, World!");
		}
		if (url.pathname === "/random") {
			return new Response(crypto.randomUUID());
		}
		return new Response("Not Found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;

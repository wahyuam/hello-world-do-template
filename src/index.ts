import { DurableObject } from "cloudflare:workers";



// ======================================
// DURABLE OBJECT
// ======================================

export class MyDurableObject extends DurableObject<Env> {

	clients: WebSocket[] = [];

	latestData = {
		height: 100
	};



	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
	}



	async fetch(request: Request): Promise<Response> {

		const url = new URL(request.url);



		// ==========================
		// WEBSOCKET CLIENT
		// ==========================

		if (url.pathname === "/ws") {

			const pair = new WebSocketPair();

			const client = pair[0];
			const server = pair[1];

			server.accept();

			this.clients.push(server);



			// kirim data terakhir
			server.send(
				JSON.stringify(this.latestData)
			);



			server.addEventListener("close", () => {

				this.clients =
					this.clients.filter(
						c => c !== server
					);
			});



			return new Response(null, {
				status: 101,
				webSocket: client
			});
		}



		// ==========================
		// UPDATE DATA DARI ESP32
		// ==========================

		if (url.pathname === "/update") {

			const data = await request.json();

			this.latestData = data as any;



			// broadcast ke semua client
			for (const client of this.clients) {

				try {

					client.send(
						JSON.stringify(data)
					);

				} catch (e) {}
			}



			return Response.json({
				success: true
			});
		}



		return new Response(
			"Wave Monitor Active"
		);
	}
}



// ======================================
// MAIN WORKER
// ======================================

export default {

	async fetch(
		request: Request,
		env: Env
	): Promise<Response> {

		const id =
			env.MY_DURABLE_OBJECT
			.idFromName("main");

		const stub =
			env.MY_DURABLE_OBJECT
			.get(id);

		return stub.fetch(request);
	},
} satisfies ExportedHandler<Env>;

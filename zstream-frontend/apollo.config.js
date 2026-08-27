import "dotenv/config";

module.exports = {
	service: {
		service: {
			endpoints: {
				endpoint: process.env.NEST_PUBLIC_SERVER_URL,
				skipSSLValidation: true,
			},
		},
	},
};

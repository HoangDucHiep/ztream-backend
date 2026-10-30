import { ApolloClient, InMemoryCache } from "@apollo/client";
import createUploadLink from "apollo-upload-client/public/createUploadLink.js";
import { SERVER_URL } from "./constants/url.constants";

const httpLink = createUploadLink({
	uri: SERVER_URL,
	credentials: "include",
	headers: {
		"apollo-require-preflight": "true",
	},
});

export const client = new ApolloClient({
	link: httpLink,
	cache: new InMemoryCache(),
});

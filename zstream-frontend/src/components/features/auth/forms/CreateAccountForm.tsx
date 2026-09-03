"use client";

import { useForm } from "react-hook-form";
import { AuthWrapper } from "../AuthWrapper";
import {
	createAccountSchema,
	TypeCreateAccountSchema,
} from "@/schemas/auth/create-account.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
} from "@/components/ui/common/Form";
import { Input } from "@/components/ui/common/Input";
import { Button } from "@/components/ui/common/Button";

export function CreateAccountForm() {
	const form = useForm<TypeCreateAccountSchema>({
		resolver: zodResolver(createAccountSchema),
		defaultValues: {
			username: "",
			email: "",
			password: "",
		},
	});

	const { isValid } = form.formState;

	function onSubmit(data: TypeCreateAccountSchema) {
		console.log(data);
	}

	return (
		<AuthWrapper
			heading="Registration in TeaStream"
			backButtonLabel="Do you have an account? Log in"
			backButtonHref="/account/login"
		>
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className="grid gap-y-3"
				>
					<FormField
						control={form.control}
						name="username"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Username</FormLabel>
								<FormControl>
									<Input placeholder="johndoe" {...field} />
								</FormControl>
								<FormDescription>
									Field for entering a name
								</FormDescription>
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="email"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Email</FormLabel>
								<FormControl>
									<Input
										placeholder="john.doe@example.com"
										{...field}
									/>
								</FormControl>
								<FormDescription>
									Field for entering email
								</FormDescription>
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="password"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Password</FormLabel>
								<FormControl>
									<Input
										placeholder="********"
										type="password"
										{...field}
									/>
								</FormControl>
								<FormDescription>
									Field for entering password
								</FormDescription>
							</FormItem>
						)}
					/>

					<Button className="mt-2 w-full" disabled={!isValid}>
						Continue
					</Button>
				</form>
			</Form>
		</AuthWrapper>
	);
}

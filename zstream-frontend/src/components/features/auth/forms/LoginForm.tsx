"use client";

import {
	LoginUserMutation,
	useLoginUserMutation,
} from "@/graphql/generated/output";
import {} from "@/schemas/auth/create-account.schema";
import { loginSchema, TypeLoginSchema } from "@/schemas/auth/login-schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { AuthWrapper } from "../AuthWrapper";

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
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
	InputOTP,
	InputOTPGroup,
	InputOTPSlot,
} from "@/components/ui/common/InputOTP";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export function LoginForm() {
	const t = useTranslations("auth.login");

	const router = useRouter();

	const { auth } = useAuth();

	const [isShowTwoFactor, setIsShowTwoFactor] = useState(false);

	const form = useForm<TypeLoginSchema>({
		resolver: zodResolver(loginSchema),
		defaultValues: {
			login: "",
			password: "",
		},
	});

	const [login, { loading: isLoadingLogin }] = useLoginUserMutation({
		onCompleted(data: LoginUserMutation) {
			if (data.login.message === "TOTP code required") {
				setIsShowTwoFactor(true);
			} else {
				auth();
				toast.success(t("successMessage"));
				router.push("/dashboard/settings");
			}
		},
		onError() {
			toast.error(t("errorMessage"));
		},
	});

	const { isValid } = form.formState;

	function onSubmit(data: TypeLoginSchema) {
		login({ variables: { data } });
	}

	return (
		<AuthWrapper
			heading={t("heading")}
			backButtonLabel={t("backButtonLabel")}
			backButtonHref="/account/login"
		>
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className="grid gap-y-3"
				>
					{isShowTwoFactor ? (
						<FormField
							control={form.control}
							name="pin"
							render={({ field }) => (
								<FormItem>
									<FormLabel>{t("pinLabel")}</FormLabel>
									<FormControl>
										<InputOTP maxLength={6} {...field}>
											<InputOTPGroup>
												<InputOTPSlot index={0} />
												<InputOTPSlot index={1} />
												<InputOTPSlot index={2} />
												<InputOTPSlot index={3} />
												<InputOTPSlot index={4} />
												<InputOTPSlot index={5} />
											</InputOTPGroup>
										</InputOTP>
									</FormControl>
									<FormDescription>
										{t("pinDescription")}
									</FormDescription>
								</FormItem>
							)}
						/>
					) : (
						<>
							<FormField
								control={form.control}
								name="login"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{t("loginLabel")}</FormLabel>
										<FormControl>
											<Input
												placeholder="johndoe"
												disabled={isLoadingLogin}
												{...field}
											/>
										</FormControl>
										<FormDescription>
											{t("loginDescription")}
										</FormDescription>
									</FormItem>
								)}
							/>

							<FormField
								control={form.control}
								name="password"
								render={({ field }) => (
									<FormItem>
										<div className="flex items-center justify-between">
											<FormLabel>
												{t("passwordLabel")}
											</FormLabel>
											<Link
												href="/account/recovery"
												className="ml-auto inline-block text-sm"
											>
												{t("forgotPassword")}
											</Link>
										</div>

										<FormControl>
											<Input
												placeholder="********"
												type="password"
												disabled={isLoadingLogin}
												{...field}
											/>
										</FormControl>
										<FormDescription>
											{t("passwordDescription")}
										</FormDescription>
									</FormItem>
								)}
							/>
						</>
					)}

					<Button
						className="mt-2 w-full"
						disabled={!isValid || isLoadingLogin}
					>
						{t("submitButton")}
					</Button>
				</form>
			</Form>
		</AuthWrapper>
	);
}

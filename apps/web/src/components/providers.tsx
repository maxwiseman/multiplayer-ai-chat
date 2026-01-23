"use client";

import { RealtimeProvider } from "@upstash/realtime/client";
import { ThemeProvider } from "./theme-provider";
import { Toaster } from "./ui/sonner";

export default function Providers({ children }: { children: React.ReactNode }) {
	return (
		<ThemeProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
		>
			<RealtimeProvider>{children}</RealtimeProvider>
			<Toaster richColors />
		</ThemeProvider>
	);
}

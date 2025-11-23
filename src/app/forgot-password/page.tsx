

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/firebase";

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: "Silakan masukkan alamat email yang valid." }),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, data.email);
      toast({
        title: "Periksa Email Anda",
        description: `Tautan pengaturan ulang kata sandi telah dikirim ke ${data.email}.`,
      });
      setIsSubmitted(true);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: (error as Error).message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-muted/40">
      <div className="w-full max-w-md">
        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="font-headline text-3xl">Lupa Kata Sandi?</CardTitle>
            <CardDescription>
              {isSubmitted
                ? "Anda dapat menutup halaman ini sekarang."
                : "Jangan khawatir, kami akan mengirimkan instruksi pengaturan ulang."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isSubmitted ? (
                <div className="text-center text-sm text-muted-foreground p-8">
                    <p>Jika email terdaftar di sistem kami, Anda akan segera menerima pesan. Mohon periksa juga folder spam Anda.</p>
                </div>
            ) : (
                <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                            <Input placeholder="nama@coffeeshop.com" {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Mengirim..." : "Kirim Tautan Atur Ulang"}
                    </Button>
                </form>
                </Form>
            )}
          </CardContent>
           <CardHeader className="items-center">
                <Button variant="link" asChild>
                    <Link href="/">Kembali ke Halaman Masuk</Link>
                </Button>
           </CardHeader>
        </Card>
      </div>
    </main>
  );
}

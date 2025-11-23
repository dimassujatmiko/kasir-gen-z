
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import Link from "next/link";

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
import { useAuth } from "@/contexts/auth-context";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const signupSchema = z.object({
  name: z.string().min(1, { message: "Name is required." }),
  businessName: z.string().min(1, { message: "Business name is required." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  phone: z.string().min(1, { message: "Phone number is required." }),
  password: z.string().min(8, { message: "Password must be at least 8 characters." }),
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const { signup, user } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      businessName: "",
      email: "",
      phone: "",
      password: "",
    },
  });

  React.useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  const onSubmit = async (data: SignupFormValues) => {
    setIsLoading(true);
    try {
      if (!signup) {
        throw new Error("Signup function is not available.");
      }
      await signup(data.name, data.businessName, data.email, data.phone, data.password);
      router.push("/dashboard");
      toast({
        title: "Account Created!",
        description: "Welcome to your new dashboard.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Registration Failed",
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
            <div className="flex justify-center items-center mb-4">
              <div className="bg-primary p-3 rounded-full">
                <svg xmlns="http://www.w3.org/2000/svg" width="50" height="50" viewBox="0 0 375 374.999991" preserveAspectRatio="xMidYMid meet" className="h-8 w-8 text-primary-foreground stroke-current fill-current"><path d="M 368.234375 187.488281 C 368.234375 235.773438 349.4375 281.167969 315.292969 315.300781 C 281.15625 349.4375 235.761719 368.246094 187.476562 368.246094 C 143.679688 368.246094 102.261719 352.773438 69.460938 324.417969 C 66.097656 321.515625 62.832031 318.480469 59.664062 315.3125 C 58.980469 314.628906 58.320312 313.929688 57.644531 313.238281 L 65.78125 302.132812 L 219.464844 92.332031 L 147.472656 92.332031 C 124.976562 92.332031 109.070312 94.875 99.753906 99.9375 C 90.292969 105.152344 83.089844 115.363281 78.164062 130.585938 L 73.425781 130.585938 C 73.5625 124.140625 74.722656 113.308594 76.925781 98.09375 C 78.019531 90.6875 78.566406 85.480469 78.566406 82.464844 C 78.566406 82.054688 78.421875 79.515625 78.152344 74.859375 C 91.996094 76.5 110.78125 77.328125 134.507812 77.328125 L 250.09375 77.328125 L 77.5 313.429688 C 106.929688 339.160156 145.417969 354.769531 187.488281 354.769531 C 279.726562 354.769531 354.761719 279.726562 354.761719 187.488281 C 354.761719 151.191406 343.128906 117.5625 323.410156 90.113281 L 332.121094 79.046875 C 355.558594 110.15625 368.234375 147.847656 368.234375 187.488281 Z M 187.488281 20.207031 C 225.003906 20.207031 259.679688 32.625 287.621094 53.574219 L 109.425781 294.105469 L 225.628906 294.105469 C 240.855469 294.105469 257.71875 294.921875 276.230469 296.574219 C 276.777344 290.953125 279.3125 280.945312 283.835938 266.539062 C 288.640625 251.3125 291.175781 240.691406 291.445312 234.660156 L 286.707031 234.660156 C 280.945312 247.546875 272.789062 258.105469 262.234375 266.328125 C 251.265625 274.835938 232.8125 279.082031 206.910156 279.082031 L 140.882812 279.082031 L 300.058594 63.859375 L 308.15625 52.921875 C 304.140625 49.308594 299.984375 45.878906 295.699219 42.671875 C 264.625 19.351562 227.03125 6.730469 187.488281 6.730469 C 139.203125 6.730469 93.808594 25.535156 59.671875 59.671875 C 25.527344 93.808594 6.730469 139.203125 6.730469 187.488281 C 6.730469 220.53125 15.546875 252.214844 32.050781 279.871094 L 41.980469 269.9375 C 28.128906 245.589844 20.207031 217.445312 20.207031 187.488281 C 20.207031 95.25 95.242188 20.207031 187.488281 20.207031 Z" fill="currentColor" fillOpacity="1" fillRule="nonzero" /></svg>
              </div>
            </div>
            <CardTitle className="font-headline text-3xl">Create your Account</CardTitle>
            <CardDescription>Start managing your business in minutes.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. John Doe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="businessName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Kopi Koding" {...field} />
                      </FormControl>
                      <FormMessage />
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
                        <Input placeholder="owner@business.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 081234567890" {...field} />
                      </FormControl>
                      <FormMessage />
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
                        <Input type="password" placeholder="••••••••" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Creating Account..." : "Create Account"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="text-center text-sm text-muted-foreground">
            Already have an account? <Link href="/" className="underline ml-1">Sign In</Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}

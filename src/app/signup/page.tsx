
"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import Link from "next/link";
import { doc, setDoc, runTransaction, collection, serverTimestamp, getDoc, writeBatch } from "firebase/firestore";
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
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useUser, useAuth, useFirestore, FirestorePermissionError, errorEmitter } from "@/firebase";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import type { User, Branch, UserData } from "@/lib/types";
import { Eye, EyeOff } from "lucide-react";


const signupSchema = z.object({
  name: z.string().min(1, { message: "Nama wajib diisi." }),
  businessName: z.string().min(1, { message: "Nama bisnis wajib diisi." }),
  phone: z.string().min(10, { message: "Nomor telepon minimal 10 digit." }),
  email: z.string().email({ message: "Silakan masukkan alamat email yang valid." }),
  password: z.string().min(8, { message: "Kata sandi minimal 8 karakter." }),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok.",
    path: ["confirmPassword"],
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const auth = useAuth();
  const db = useFirestore();
  const { user } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const form = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      businessName: "",
      phone: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  React.useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  const onSubmit = async (data: SignupFormValues) => {
    setIsLoading(true);
    let firebaseUser;
    try {
      // Step 1: Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      firebaseUser = userCredential.user;

      if (!firebaseUser) {
        throw new Error("Gagal membuat pengguna di Firebase Auth.");
      }
      
      const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name)}&background=random&color=fff&bold=true`;

      // Step 2: Update Firebase Auth profile
      await updateProfile(firebaseUser, {
        displayName: data.name,
        photoURL: avatarUrl,
      });
      
      // Step 3: Create User Document in Firestore
      // This is a separate step to satisfy security rules that might check for user existence.
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const tempUserDoc = {
          id: firebaseUser.uid,
          name: data.name,
          email: data.email,
          phone: data.phone,
          role: 'owner',
          avatarUrl: avatarUrl,
          subscriptionStatus: 'trial',
          trialEndsAt: new Date(new Date().setDate(new Date().getDate() + 7)).getTime(), // 7-day trial
          status: 'active',
          // tenant_id and branch_ids will be added in the next step
          tenant_id: null,
          branch_ids: [],
      };
      await setDoc(userDocRef, tempUserDoc);


      // Step 4: Create Tenant and Branch, then update the User document
      const newTenantId = `tenant-${firebaseUser.uid}`;
      const tenantDocRef = doc(db, "tenants", newTenantId);
      const branchDocRef = doc(collection(db, "branches"));

      await runTransaction(db, async (transaction) => {
          // Read the user doc to ensure it's not tampered with
          const freshUserDoc = await transaction.get(userDocRef);
          if (!freshUserDoc.exists()) {
              throw "User document does not exist, cannot proceed.";
          }

          // Define the new tenant and branch
          const newTenantDoc = {
              id: newTenantId,
              name: data.businessName,
              ownerId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              status: 'active',
              menuVersion: 1,
          };
          const newBranchDoc: Omit<Branch, 'id'> = {
              tenant_id: newTenantId,
              name: "Cabang Utama",
              location: data.businessName,
              createdAt: serverTimestamp(),
              heroImageUrl: `https://picsum.photos/seed/${data.businessName.replace(/\s/g, '')}/1200/400`,
          };
          
          // Write tenant and branch
          transaction.set(tenantDocRef, newTenantDoc);
          transaction.set(branchDocRef, newBranchDoc);

          // Finally, update the user document with the new tenant and branch info
          transaction.update(userDocRef, {
              tenant_id: newTenantId,
              branch_ids: [branchDocRef.id]
          });
      }).catch(serverError => {
          const permissionError = new FirestorePermissionError({
            path: `tenants/${newTenantId}`, 
            operation: 'create',
            requestResourceData: { name: data.businessName, ownerId: firebaseUser?.uid },
          });
          errorEmitter.emit('permission-error', permissionError);
          throw serverError;
      });

      // After successful transaction, set the active branch in localStorage
      localStorage.setItem("active_branch_id", branchDocRef.id);

      toast({
        title: "Akun Dibuat!",
        description: `Selamat datang, ${data.name}! Bisnis Anda "${data.businessName}" telah dibuat.`,
      });
      
      router.push("/dashboard");

    } catch (error: any) {
       if (!(error instanceof FirestorePermissionError)) {
        toast({
            variant: "destructive",
            title: "Pendaftaran Gagal",
            description: error.code === 'auth/email-already-in-use' 
            ? 'Email ini sudah terdaftar. Silakan gunakan email lain atau masuk.'
            : error.message || "Terjadi kesalahan tak terduga.",
        });
       }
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
              <svg xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" width="50" height="50" viewBox="0 0 375 374.999991" preserveAspectRatio="xMidYMid" className="h-8 w-8 text-primary-foreground stroke-current fill-current"><path d="M 368.234375 187.488281 C 368.234375 235.773438 349.4375 281.167969 315.292969 315.300781 C 281.15625 349.4375 235.761719 368.246094 187.476562 368.246094 C 143.679688 368.246094 102.261719 352.773438 69.460938 324.417969 C 66.097656 321.515625 62.832031 318.480469 59.664062 315.3125 C 58.980469 314.628906 58.320312 313.929688 57.644531 313.238281 L 65.78125 302.132812 L 219.464844 92.332031 L 147.472656 92.332031 C 124.976562 92.332031 109.070312 94.875 99.753906 99.9375 C 90.292969 105.152344 83.089844 115.363281 78.164062 130.585938 L 73.425781 130.585938 C 73.5625 124.140625 74.722656 113.308594 76.925781 98.09375 C 78.019531 90.6875 78.566406 85.480469 78.566406 82.464844 C 78.566406 82.054688 78.421875 79.515625 78.152344 74.859375 C 91.996094 76.5 110.78125 77.328125 134.507812 77.328125 L 250.09375 77.328125 L 77.5 313.429688 C 106.929688 339.160156 145.417969 354.769531 187.488281 354.769531 C 279.726562 354.769531 354.761719 279.726562 354.761719 187.488281 C 354.761719 151.191406 343.128906 117.5625 323.410156 90.113281 L 332.121094 79.046875 C 355.558594 110.15625 368.234375 147.847656 368.234375 187.488281 Z M 187.488281 20.207031 C 225.003906 20.207031 259.679688 32.625 287.621094 53.574219 L 109.425781 294.105469 L 225.628906 294.105469 C 240.855469 294.105469 257.71875 294.921875 276.230469 296.574219 C 276.777344 290.953125 279.3125 280.945312 283.835938 266.539062 C 288.640625 251.3125 291.175781 240.691406 291.445312 234.660156 L 286.707031 234.660156 C 280.945312 247.546875 272.789062 258.105469 262.234375 266.328125 C 251.265625 274.835938 232.8125 279.082031 206.910156 279.082031 L 140.882812 279.082031 L 300.058594 63.859375 L 308.15625 52.921875 C 304.140625 49.308594 299.984375 45.878906 295.699219 42.671875 C 264.625 19.351562 227.03125 6.730469 187.488281 6.730469 C 139.203125 6.730469 93.808594 25.535156 59.671875 59.671875 C 25.527344 93.808594 6.730469 139.203125 6.730469 187.488281 C 6.730469 220.53125 15.546875 252.214844 32.050781 279.871094 L 41.980469 269.9375 C 28.128906 245.589844 20.207031 217.445312 20.207031 187.488281 C 20.207031 95.25 95.242188 20.207031 187.488281 20.207031 Z M 187.488281 20.207031 " fill="currentColor" fillOpacity="1" fillRule="nonzero" /></svg>
              </div>
            </div>
            <CardTitle className="font-headline text-3xl">Buat Akun Anda</CardTitle>
            <CardDescription>Mulai kelola bisnis Anda dalam hitungan menit.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" suppressHydrationWarning>
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama Lengkap</FormLabel>
                      <FormControl>
                        <Input placeholder="cth. Budi Doremi" {...field} />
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
                      <FormLabel>Nama Bisnis</FormLabel>
                      <FormControl>
                        <Input placeholder="cth. Kopi Koding" {...field} />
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
                        <Input placeholder="pemilik@bisnis.com" {...field} />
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
                      <FormLabel>Nomor Telepon</FormLabel>
                      <FormControl>
                        <Input type="tel" placeholder="cth. 081234567890" {...field} />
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
                      <FormLabel>Kata Sandi</FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input type={showPassword ? "text" : "password"} placeholder="••••••••" {...field} />
                        </FormControl>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="confirmPassword"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Konfirmasi Kata Sandi</FormLabel>
                       <div className="relative">
                        <FormControl>
                          <Input type={showConfirmPassword ? "text" : "password"} placeholder="••••••••" {...field} />
                        </FormControl>
                         <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Membuat Akun..." : "Buat Akun"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-center text-sm text-muted-foreground">
             <p>Sudah punya akun?</p>
             <Link href="/" className="underline ml-1">Masuk</Link>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  } from "@/components/ui/card";
  
  export default function SettingsPage() {
    return (
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Settings</h1>
            <p className="text-muted-foreground">
              Manage your account and branch settings.
            </p>
          </div>
        </div>
  
        <Card>
          <CardHeader>
            <CardTitle>Under Construction</CardTitle>
            <CardDescription>
              This page is currently under construction. Check back soon!
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>More settings and configurations will be available here in the future.</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
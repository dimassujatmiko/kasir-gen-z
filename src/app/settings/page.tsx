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
              Manage your account and branch-wide settings.
            </p>
          </div>
        </div>
  
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Under Construction</CardTitle>
            <CardDescription>
              This settings page is currently under construction.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">More account and branch configurations will be available here in a future update. Thank you for your patience!</p>
          </CardContent>
        </Card>
      </div>
    );
  }
  
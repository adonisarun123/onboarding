import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Loader2, LogOut, TrendingUp, Eye, CheckCircle } from "lucide-react";
import { Link } from "wouter";

export default function Analytics() {
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
  
  const { data: completionRates, isLoading: ratesLoading } = trpc.analytics.getCompletionRates.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === 'admin',
  });

  const { data: sectionViews, isLoading: viewsLoading } = trpc.analytics.getSectionViews.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === 'admin',
  });

  const { data: userEngagement, isLoading: engagementLoading } = trpc.analytics.getUserEngagement.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === 'admin',
  });

  const { data: sections } = trpc.handbook.getAllSections.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === 'admin',
  });

  if (authLoading || ratesLoading || viewsLoading || engagementLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md mx-4 p-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Authentication Required</h2>
          <p className="text-gray-600 mb-6">Please sign in to access analytics</p>
          <Button asChild size="lg">
            <a href={getLoginUrl()}>Sign In</a>
          </Button>
        </Card>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-6 text-center">
          <h2 className="text-2xl font-bold mb-4 text-red-600">Access Denied</h2>
          <p className="text-gray-600 mb-6">You do not have permission to access analytics</p>
          <Button asChild>
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        </Card>
      </div>
    );
  }

  // Calculate summary stats
  const totalViews = sectionViews?.reduce((sum, v) => sum + Number(v.viewCount), 0) ?? 0;
  const avgCompletionRate = completionRates?.length 
    ? Math.round(completionRates.reduce((sum, r) => sum + r.completionPercentage, 0) / completionRates.length)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link href="/admin">
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Analytics Dashboard</h1>
                <p className="text-sm text-gray-500">Employee engagement and completion metrics</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500">Administrator</p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => logout()}>
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Section Views</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalViews}</div>
              <p className="text-xs text-muted-foreground">Across all sections</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Completion Rate</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{avgCompletionRate}%</div>
              <p className="text-xs text-muted-foreground">Across all sections</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Users</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{userEngagement?.length ?? 0}</div>
              <p className="text-xs text-muted-foreground">With recorded activity</p>
            </CardContent>
          </Card>
        </div>

        {/* Completion Rates Table */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Section Completion Rates</CardTitle>
            <CardDescription>Track how many employees have completed each section</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Section</TableHead>
                  <TableHead className="text-right">Total Users</TableHead>
                  <TableHead className="text-right">Completed</TableHead>
                  <TableHead className="text-right">Completion Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {completionRates?.map((rate) => (
                  <TableRow key={rate.sectionId}>
                    <TableCell className="font-medium">{rate.sectionTitle}</TableCell>
                    <TableCell className="text-right">{rate.totalUsers}</TableCell>
                    <TableCell className="text-right">{rate.completedUsers}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-600 h-2 rounded-full" 
                            style={{ width: `${rate.completionPercentage}%` }}
                          />
                        </div>
                        <span className="font-semibold">{rate.completionPercentage}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Section Views Table */}
        <Card>
          <CardHeader>
            <CardTitle>Section View Counts</CardTitle>
            <CardDescription>Most viewed handbook sections</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Section</TableHead>
                  <TableHead className="text-right">View Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sectionViews
                  ?.sort((a, b) => Number(b.viewCount) - Number(a.viewCount))
                  .map((view) => {
                    const section = sections?.find(s => s.id === view.sectionId);
                    return (
                      <TableRow key={view.sectionId}>
                        <TableCell className="font-medium">
                          {section?.title ?? `Section ${view.sectionId}`}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {Number(view.viewCount)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

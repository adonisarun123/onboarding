import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { BookOpen, Clock, CheckCircle2, Loader2, LogOut } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
  const { data: sections, isLoading: sectionsLoading } = trpc.handbook.getAllSections.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const { data: progressData } = trpc.progress.getOverallProgress.useQuery(undefined, {
    enabled: isAuthenticated,
  });
  const { data: userProgress } = trpc.progress.getUserProgress.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (authLoading || sectionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome to EzyHelpers Handbook</CardTitle>
            <CardDescription>Please sign in to access the employee onboarding handbook</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button asChild size="lg">
              <a href={getLoginUrl()}>Sign In</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const completedSections = userProgress?.filter(p => p.completed).length ?? 0;
  const totalSections = sections?.length ?? 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              E
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">EzyHelpers Handbook</h1>
              <p className="text-sm text-gray-500">Employee Onboarding</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {user?.role === 'admin' && (
              <Button variant="outline" asChild>
                <Link href="/admin">Admin Panel</Link>
              </Button>
            )}
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-gray-900">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => logout()}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Progress Overview */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Your Progress</CardTitle>
            <CardDescription>
              Track your journey through the onboarding handbook
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  {completedSections} of {totalSections} sections completed
                </span>
                <span className="text-2xl font-bold text-primary">
                  {progressData?.percentage ?? 0}%
                </span>
              </div>
              <Progress value={progressData?.percentage ?? 0} className="h-3" />
            </div>
          </CardContent>
        </Card>

        {/* Handbook Sections */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Handbook Sections</h2>
          <p className="text-gray-600">Click on any section to start reading</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sections?.map((section) => {
            const progress = userProgress?.find(p => p.sectionId === section.id);
            const isCompleted = progress?.completed ?? false;

            return (
              <Link key={section.id} href={`/handbook/${section.slug}`}>
                <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl">{section.icon}</span>
                        <div>
                          <CardTitle className="text-lg">{section.title}</CardTitle>
                        </div>
                      </div>
                      {isCompleted && (
                        <CheckCircle2 className="h-6 w-6 text-green-600 flex-shrink-0" />
                      )}
                    </div>
                    <CardDescription className="mt-2">
                      {section.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock className="h-4 w-4" />
                        <span>{section.estimatedReadTime} min</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <BookOpen className="h-4 w-4" />
                        <span>Section {section.orderIndex}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}

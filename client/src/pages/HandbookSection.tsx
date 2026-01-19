import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Loader2, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { Streamdown } from "streamdown";
import { toast } from "sonner";

export default function HandbookSection() {
  const { slug } = useParams<{ slug: string }>();
  const [, setLocation] = useLocation();
  const { user, loading: authLoading, isAuthenticated, logout } = useAuth();
  const [timeSpent, setTimeSpent] = useState(0);

  const { data: section, isLoading: sectionLoading } = trpc.handbook.getSectionBySlug.useQuery(
    { slug: slug ?? "" },
    { enabled: isAuthenticated && !!slug }
  );

  const { data: sections } = trpc.handbook.getAllSections.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: userProgress } = trpc.progress.getUserProgress.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const markCompleteMutation = trpc.progress.markSectionComplete.useMutation({
    onSuccess: () => {
      toast.success("Section marked as complete!");
      trpc.useUtils().progress.getUserProgress.invalidate();
      trpc.useUtils().progress.getOverallProgress.invalidate();
    },
  });

  const updateTimeSpentMutation = trpc.progress.updateTimeSpent.useMutation();

  // Track time spent
  useEffect(() => {
    if (!section || !isAuthenticated) return;

    const interval = setInterval(() => {
      setTimeSpent(prev => prev + 1);
    }, 1000);

    return () => {
      clearInterval(interval);
      if (timeSpent > 0 && section) {
        updateTimeSpentMutation.mutate({
          sectionId: section.id,
          secondsSpent: timeSpent,
        });
      }
    };
  }, [section, isAuthenticated, timeSpent]);

  if (authLoading || sectionLoading) {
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
          <p className="text-gray-600 mb-6">Please sign in to access the handbook</p>
          <Button asChild size="lg">
            <a href={getLoginUrl()}>Sign In</a>
          </Button>
        </Card>
      </div>
    );
  }

  if (!section) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-6 text-center">
          <h2 className="text-2xl font-bold mb-4">Section Not Found</h2>
          <Button asChild>
            <Link href="/dashboard">Back to Dashboard</Link>
          </Button>
        </Card>
      </div>
    );
  }

  const progress = userProgress?.find(p => p.sectionId === section.id);
  const isCompleted = progress?.completed ?? false;

  const currentIndex = sections?.findIndex(s => s.id === section.id) ?? -1;
  const prevSection = currentIndex > 0 ? sections?.[currentIndex - 1] : null;
  const nextSection = currentIndex < (sections?.length ?? 0) - 1 ? sections?.[currentIndex + 1] : null;

  const handleToggleComplete = () => {
    markCompleteMutation.mutate({
      sectionId: section.id,
      completed: !isCompleted,
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" asChild>
                <Link href="/dashboard">
                  <ArrowLeft className="h-5 w-5" />
                </Link>
              </Button>
              <div>
                <h1 className="text-lg font-bold text-gray-900">{section.title}</h1>
                <p className="text-sm text-gray-500">Section {section.orderIndex} of {sections?.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {user?.role === 'admin' && (
                <Button variant="outline" size="sm" asChild>
                  <Link href="/admin">Admin</Link>
                </Button>
              )}
              <Button variant="ghost" size="icon" onClick={() => logout()}>
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Section Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-5xl">{section.icon}</span>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{section.title}</h1>
              <p className="text-gray-600 mt-1">{section.description}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 mt-4">
            <Button
              onClick={handleToggleComplete}
              variant={isCompleted ? "default" : "outline"}
              className="gap-2"
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="h-5 w-5" />
                  Completed
                </>
              ) : (
                <>
                  <Circle className="h-5 w-5" />
                  Mark as Complete
                </>
              )}
            </Button>
            <span className="text-sm text-gray-500">
              Estimated reading time: {section.estimatedReadTime} minutes
            </span>
          </div>
        </div>

        {/* Content */}
        <Card className="p-8 mb-8">
          <div className="prose prose-lg max-w-none">
            <Streamdown>{section.content}</Streamdown>
          </div>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          {prevSection ? (
            <Button variant="outline" asChild>
              <Link href={`/handbook/${prevSection.slug}`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Previous: {prevSection.title}
              </Link>
            </Button>
          ) : (
            <div />
          )}

          {nextSection ? (
            <Button asChild>
              <Link href={`/handbook/${nextSection.slug}`}>
                Next: {nextSection.title}
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href="/dashboard">
                Back to Dashboard
              </Link>
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}

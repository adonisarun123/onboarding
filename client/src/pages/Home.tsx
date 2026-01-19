import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { Loader2, BookOpen, Users, BarChart3 } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect } from "react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (!loading && isAuthenticated) {
      setLocation("/dashboard");
    }
  }, [loading, isAuthenticated, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center justify-center h-20 w-20 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white font-bold text-3xl mb-6 shadow-lg">
            E
          </div>
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Welcome to EzyHelpers
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Your comprehensive employee onboarding handbook. Everything you need to succeed in your new role.
          </p>
          <Button asChild size="lg" className="text-lg px-8 py-6">
            <a href={getLoginUrl()}>Sign In to Get Started</a>
          </Button>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle>Comprehensive Content</CardTitle>
              <CardDescription>
                12 detailed sections covering everything from company values to department-specific procedures
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto h-12 w-12 rounded-lg bg-green-100 flex items-center justify-center mb-4">
                <BarChart3 className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>Track Your Progress</CardTitle>
              <CardDescription>
                Mark sections as complete and monitor your onboarding journey with real-time progress tracking
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto h-12 w-12 rounded-lg bg-purple-100 flex items-center justify-center mb-4">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <CardTitle>Admin Insights</CardTitle>
              <CardDescription>
                Administrators can view engagement analytics and completion rates across the team
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* What You'll Learn */}
        <div className="mt-16 max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">
            What You'll Learn
          </h2>
          <Card>
            <CardContent className="pt-6">
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <span className="text-2xl">👋</span>
                  <div>
                    <strong>Welcome & Mission:</strong> Understand our purpose and foundational principles
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-2xl">🎯</span>
                  <div>
                    <strong>Vision & Values:</strong> Learn what drives us and our core beliefs
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-2xl">🛠️</span>
                  <div>
                    <strong>Services & Structure:</strong> Explore our offerings and organizational hierarchy
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-2xl">📋</span>
                  <div>
                    <strong>Policies & Communication:</strong> Master professional conduct and communication guidelines
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-2xl">🔧</span>
                  <div>
                    <strong>Tools & SOPs:</strong> Get hands-on with our systems and department procedures
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-2xl">🚀</span>
                  <div>
                    <strong>Your Journey:</strong> Follow your personalized 90-day onboarding roadmap
                  </div>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* CTA */}
        <div className="mt-16 text-center">
          <p className="text-gray-600 mb-4">Ready to begin your journey?</p>
          <Button asChild size="lg" variant="outline" className="text-lg px-8 py-6">
            <a href={getLoginUrl()}>Access the Handbook</a>
          </Button>
        </div>
      </div>
    </div>
  );
}

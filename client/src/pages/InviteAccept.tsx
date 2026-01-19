import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { CheckCircle, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useRoute } from "wouter";

export default function InviteAccept() {
  const [, params] = useRoute("/invite/:token");
  const token = params?.token ?? "";
  const [accepting, setAccepting] = useState(false);

  const { data: invitation, isLoading, error } = trpc.invitations.getByToken.useQuery(
    { token },
    { enabled: !!token }
  );

  const acceptMutation = trpc.invitations.accept.useMutation();

  useEffect(() => {
    // Auto-accept if invitation is valid
    if (invitation && !accepting && !acceptMutation.isSuccess) {
      setAccepting(true);
      acceptMutation.mutate({ token });
    }
  }, [invitation, accepting, acceptMutation, token]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md mx-4 p-6 text-center">
          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Verifying Invitation</h2>
          <p className="text-gray-600">Please wait while we verify your invitation...</p>
        </Card>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md mx-4 p-6 text-center">
          <XCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2 text-red-600">Invalid Invitation</h2>
          <p className="text-gray-600 mb-6">
            {error?.message || "This invitation link is invalid or has expired."}
          </p>
          <Button asChild>
            <a href="/">Go to Homepage</a>
          </Button>
        </Card>
      </div>
    );
  }

  if (acceptMutation.isSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md mx-4 p-6 text-center">
          <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Invitation Accepted!</h2>
          <p className="text-gray-600 mb-6">
            Welcome to EzyHelpers! Your invitation has been accepted. Please sign in to access the
            onboarding handbook.
          </p>
          <Button asChild size="lg" className="w-full">
            <a href={getLoginUrl()}>Sign In to Continue</a>
          </Button>
        </Card>
      </div>
    );
  }

  if (acceptMutation.isError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md mx-4 p-6 text-center">
          <XCircle className="h-12 w-12 text-red-600 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2 text-red-600">Error Accepting Invitation</h2>
          <p className="text-gray-600 mb-6">{acceptMutation.error.message}</p>
          <Button asChild>
            <a href="/">Go to Homepage</a>
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <Card className="w-full max-w-md mx-4 p-6 text-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
        <h2 className="text-xl font-bold mb-2">Accepting Invitation</h2>
        <p className="text-gray-600">Please wait...</p>
      </Card>
    </div>
  );
}

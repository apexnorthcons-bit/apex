import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getInvitation, acceptInvitation } from "../../firebase/members";
import { getProject } from "../../firebase/firestore";
import { signInWithGoogle } from "../../firebase/auth";
import { ROLE_CONFIG } from "../../lib/constants";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { CheckCircle, AlertCircle, Loader2 } from "lucide-react";

const AcceptInvite = () => {
  const { token } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [invite, setInvite] = useState(null);
  const [projectTitle, setProjectTitle] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | accepting | accepted | error
  const [errorMsg, setErrorMsg] = useState("");

  // Step 1: load invitation — no auth required (token is the secret)
  useEffect(() => {
    const load = async () => {
      try {
        const inv = await getInvitation(token);
        if (!inv) {
          setStatus("error");
          setErrorMsg("This invitation link is invalid or has expired.");
          return;
        }
        if (inv.status !== "pending") {
          setStatus("error");
          setErrorMsg("This invitation has already been used.");
          return;
        }
        setInvite(inv);
        setStatus("ready");
      } catch {
        setStatus("error");
        setErrorMsg("Could not load the invitation. Please try again.");
      }
    };
    load();
  }, [token]);

  // Step 2: once user is authenticated, fetch the project title
  useEffect(() => {
    if (!user || !invite) return;
    getProject(invite.projectId)
      .then((proj) => setProjectTitle(proj?.title ?? null))
      .catch(() => {});
  }, [user, invite]);

  const handleAccept = async () => {
    if (!user) return;
    setStatus("accepting");
    try {
      const { projectId } = await acceptInvitation(token, user);
      setStatus("accepted");
      setTimeout(() => navigate(`/projects/${projectId}`), 1500);
    } catch (err) {
      setStatus("error");
      setErrorMsg(err.message || "Failed to accept invitation.");
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      // error contained
    }
  };

  const roleLabel = invite ? (ROLE_CONFIG[invite.role]?.label ?? invite.role) : "";

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Project Invitation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {status === "loading" && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 size={16} className="animate-spin" />
              <span className="text-sm">Loading invitation...</span>
            </div>
          )}

          {status === "error" && (
            <div className="flex items-start gap-3 text-destructive">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <p className="text-sm">{errorMsg}</p>
            </div>
          )}

          {status === "accepted" && (
            <div className="flex items-center gap-3 text-green-600">
              <CheckCircle size={18} />
              <p className="text-sm">Invitation accepted! Redirecting...</p>
            </div>
          )}

          {(status === "ready" || status === "accepting") && invite && (
            <>
              <div className="rounded-lg bg-muted p-4 space-y-1">
                <p className="text-sm font-medium">{projectTitle ?? "Project"}</p>
                <p className="text-xs text-muted-foreground">
                  You are being invited as a{" "}
                  <span className="font-medium">{roleLabel}</span>
                </p>
              </div>

              {!user ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Sign in with Google to accept this invitation.
                  </p>
                  <Button className="w-full" onClick={handleSignIn}>
                    Sign in with Google
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Signed in as <span className="font-medium">{user.email}</span>
                  </p>
                  <Button
                    className="w-full"
                    onClick={handleAccept}
                    disabled={status === "accepting"}
                  >
                    {status === "accepting" ? "Accepting..." : "Accept invitation"}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AcceptInvite;

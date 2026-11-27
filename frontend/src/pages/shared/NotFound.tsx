import { Link } from "react-router-dom";
import { Button } from "../../design-system/Button";
import { ErrorCloudIllustration } from "../../design-system/Illustrations";

export function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-cream text-center px-6">
      <ErrorCloudIllustration size={140} />
      <h1 className="font-extrabold text-2xl text-espresso">Page not found</h1>
      <p className="text-muted max-w-sm">That page doesn't exist, or the link might be out of date.</p>
      <Link to="/"><Button>Back to Crème & Crumb</Button></Link>
    </div>
  );
}

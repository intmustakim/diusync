import Link from "next/link";
import { GitPullRequest, Send, Bug } from "lucide-react";

export function GetInvolvedCta() {
  return (
    <div className="cta mt-8 sm:mt-12">
      <div>
        <small>
          <GitPullRequest className="w-4 h-4" />
          Get involved
        </small>
        <h2>Want to build with DIUSync?</h2>
        <p>
          Whether you write code, design interfaces, or lead as a batch CR, your contributions make university life easier for thousands of students.
        </p>
      </div>

      <div className="r">
        <Link className="btn p" href="/contact">
          <Send className="w-4 h-4" />
          Contact team
        </Link>
        <Link className="btn" href="/bug">
          <Bug className="w-4 h-4" />
          Report an issue
        </Link>
      </div>
    </div>
  );
}

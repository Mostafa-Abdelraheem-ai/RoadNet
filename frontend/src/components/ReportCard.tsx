import { Link } from "react-router-dom";
import { Report } from "../types/api";
import { categoryLabel, formatRelativeTime } from "../lib/utils";
import { Badge, Card } from "./ui";

export function ReportCard({ report }: { report: Report }) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-brand-300">{categoryLabel(report.category)}</p>
          <h3 className="text-lg font-semibold text-white">{report.title}</h3>
        </div>
        <Badge>{Math.round(report.confidence_score * 100)}% confidence</Badge>
      </div>
      <p className="text-sm text-white/70">{report.description ?? "No extra details shared yet."}</p>
      <div className="flex items-center justify-between text-xs text-white/60">
        <span>{formatRelativeTime(report.created_at)}</span>
        <span>Reporter score {Math.round(report.user.reputation_score)}</span>
      </div>
      <Link className="inline-flex text-sm font-semibold text-brand-300 transition hover:text-brand-200" to={`/app/reports/${report.id}`}>
        Open report
      </Link>
    </Card>
  );
}


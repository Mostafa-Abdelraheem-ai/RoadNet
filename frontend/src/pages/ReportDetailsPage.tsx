import { FormEvent, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { addComment, fetchReport, voteReport } from "../api/reports";
import { queryClient } from "../lib/queryClient";
import { formatRelativeTime } from "../lib/utils";
import { VoteType } from "../types/api";
import { Badge, Button, Card, TextArea } from "../components/ui";

const voteActions: VoteType[] = ["confirm", "deny", "upvote", "downvote"];

export function ReportDetailsPage() {
  const { reportId = "" } = useParams();
  const [comment, setComment] = useState("");
  const query = useQuery({
    queryKey: ["report", reportId],
    queryFn: () => fetchReport(reportId)
  });

  const voteMutation = useMutation({
    mutationFn: (voteType: VoteType) => voteReport(Number(reportId), voteType),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["report", reportId] })
  });

  const commentMutation = useMutation({
    mutationFn: () => addComment(Number(reportId), comment),
    onSuccess: async () => {
      setComment("");
      await queryClient.invalidateQueries({ queryKey: ["report", reportId] });
    }
  });

  function handleCommentSubmit(event: FormEvent) {
    event.preventDefault();
    commentMutation.mutate();
  }

  if (!query.data) {
    return <div className="text-white/70">Loading report...</div>;
  }

  const report = query.data;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
      <Card className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-brand-300">{report.category.replace(/_/g, " ")}</p>
            <h1 className="text-3xl font-semibold">{report.title}</h1>
          </div>
          <Badge>{Math.round(report.confidence_score * 100)}% confidence</Badge>
        </div>
        <p className="text-white/75">{report.description}</p>
        <div className="grid gap-3 rounded-3xl bg-white/5 p-4 text-sm text-white/75 md:grid-cols-2">
          <div>Posted {formatRelativeTime(report.created_at)}</div>
          <div>Reporter reputation {Math.round(report.user.reputation_score)}</div>
          <div>Confirmations {report.confirm_count}</div>
          <div>Denials {report.deny_count}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {voteActions.map((voteType) => (
            <Button key={voteType} className="capitalize" onClick={() => voteMutation.mutate(voteType)}>
              {voteType}
            </Button>
          ))}
        </div>
      </Card>
      <Card className="space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-brand-300">Community thread</p>
          <h2 className="text-2xl font-semibold">Comments</h2>
        </div>
        <form className="space-y-3" onSubmit={handleCommentSubmit}>
          <TextArea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Share what you're seeing on the road" />
          <Button type="submit">Post comment</Button>
        </form>
        <div className="grid gap-3">
          {report.comments.map((item) => (
            <div key={item.id} className="rounded-2xl bg-white/5 p-4">
              <div className="flex items-center justify-between text-xs text-white/60">
                <span>{item.user.full_name}</span>
                <span>{formatRelativeTime(item.created_at)}</span>
              </div>
              <p className="mt-2 text-sm text-white/80">{item.content}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}


import { useState, useEffect } from "react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { getSupplierEvaluations } from "../services/evaluationService";
import ScoreBar from "../components/evaluation/ScoreBar";
import TrendIndicator from "../components/forecasting/TrendIndicator";
import Skeleton from "../components/common/Skeleton";
import { Star, TrendingUp, AlertTriangle, CalendarCheck } from "lucide-react";
function Evaluation() {
  const [supplierEvaluations, setSupplierEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  function loadData() {
    setLoadError(false);
    setLoading(true);
    getSupplierEvaluations().then(function (data) {
      setSupplierEvaluations(data);
      setLoading(false);
    }).catch(function () {
      setLoadError(true);
      setLoading(false);
    });
  }

  useEffect(function () {
    loadData();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex flex-col gap-6">
          <div>
            <Skeleton className="h-7 w-56 mb-2" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {[1, 2, 3, 4].map(function (n) {
              return (
                <div key={n} className="bg-surface border border-border rounded-xl p-4">
                  <Skeleton className="w-9 h-9 rounded-lg mb-3" />
                  <Skeleton className="h-3 w-24 mb-2" />
                  <Skeleton className="h-6 w-20" />
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(function (n) {
              return (
                <div key={n} className="bg-surface border border-border rounded-xl p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <Skeleton className="h-4 w-36 mb-2" />
                      <Skeleton className="h-3 w-48 max-w-full" />
                    </div>
                    <div className="flex flex-col items-end">
                      <Skeleton className="h-7 w-10 mb-2" />
                      <Skeleton className="h-3 w-14" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    {[1, 2, 3, 4].map(function (m) {
                      return (
                        <div key={m}>
                          <div className="flex items-center justify-between mb-1.5">
                            <Skeleton className="h-3 w-20" />
                            <Skeleton className="h-3 w-8" />
                          </div>
                          <Skeleton className="h-2 w-full rounded-full" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (loadError) {
    return (
      <DashboardLayout>
        <div className="bg-surface border border-border rounded-xl p-8 text-center">
          <AlertTriangle size={28} className="text-danger mx-auto mb-3" />
          <p className="text-sm font-semibold text-textPrimary mb-1">Could not load evaluations</p>
          <p className="text-xs text-textMuted mb-4">Check that the server is running, then try again.</p>
          <button
            onClick={loadData}
            className="px-4 py-2.5 rounded-lg bg-primary text-white text-sm font-semibold hover:opacity-90 transition"
          >
            Try again
          </button>
        </div>
      </DashboardLayout>
    );
  }

  var hasEvaluations = supplierEvaluations.length > 0;
  var avgScore = hasEvaluations
    ? Math.round(
        supplierEvaluations.reduce(function (sum, e) { return sum + e.overallScore; }, 0) / supplierEvaluations.length
      )
    : 0;
  var topPerformer = hasEvaluations
    ? supplierEvaluations.reduce(function (top, e) {
        return e.overallScore > top.overallScore ? e : top;
      }, supplierEvaluations[0])
    : null;
  var needsImprovement = supplierEvaluations.filter(function (e) { return e.overallScore < 75; }).length;
  var stats = [
    { label: "Avg Overall Score", value: avgScore, icon: Star, color: "text-primary bg-primary/10" },
    { label: "Top Performer", value: topPerformer ? topPerformer.supplierName : "None", icon: TrendingUp, color: "text-success bg-success/10" },
    { label: "Needs Improvement", value: needsImprovement, icon: AlertTriangle, color:"text-warning bg-warning/10" },
    { label: "Evaluations This Quarter", value: supplierEvaluations.length, icon: CalendarCheck, color: "text-secondary bg-secondary/10" },
  ];
  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-textPrimary">Supplier Evaluation</h1>
          <p className="text-sm text-textSecondary mt-1">Quarterly performance scorecards across quality, delivery, pricing and communication.</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {stats.map(function (s) {
            var Icon = s.icon;
            return (
              <div key={s.label} className="bg-surface border border-border rounded-xl p-4">
                <div className={"w-9 h-9 rounded-lg flex items-center justify-center mb-3 " + s.color}>
                  <Icon size={18} />
                </div>
                <p className="text-xs text-textMuted mb-1">{s.label}</p>
                <p className="text-lg md:text-xl font-bold text-textPrimary truncate">{s.value}</p>
              </div>
            );
          })}
        </div>
        {hasEvaluations ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {supplierEvaluations.map(function (e) {
              return (
                <div key={e.id} className="bg-surface border border-border rounded-xl p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <p className="text-sm font-semibold text-textPrimary">{e.supplierName}</p>
                      <p className="text-xs text-textMuted mt-0.5">{e.quarter} · Last evaluated {e.lastEvaluated}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-textPrimary">{e.overallScore}</p>
                      <TrendIndicator trend={e.trend} percent={e.trendPercent} />
                    </div>
                  </div>
                  <div className="flex flex-col gap-3">
                    <ScoreBar label="Quality" value={e.qualityScore} />
                    <ScoreBar label="Delivery" value={e.deliveryScore} />
                    <ScoreBar label="Pricing" value={e.pricingScore} />
                    <ScoreBar label="Communication" value={e.communicationScore} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-surface border border-border rounded-xl p-8 text-center">
            <p className="text-sm font-semibold text-textPrimary mb-1">No evaluations yet</p>
            <p className="text-xs text-textMuted">Supplier scorecards will appear here once suppliers have been evaluated.</p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
export default Evaluation;
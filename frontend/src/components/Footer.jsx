import { ShieldCheck, Cloud, Leaf } from "lucide-react";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "#fff" }}>KIIT ShareRide</div>
          <p style={{ margin: "0.35rem 0 0", fontSize: "0.86rem", color: "#94a3b8", maxWidth: "480px" }}>
            Same Destination. Shared Journey. Lower Cost. Built on Amazon Cognito, API Gateway,
            AWS Lambda, DynamoDB, Amazon SES, and S3.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.2rem", fontSize: "0.84rem" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <ShieldCheck size={16} color="#10b981" /> @kiit.ac.in Verified
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <Cloud size={16} color="#10b981" /> AWS Serverless
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <Leaf size={16} color="#10b981" /> Estimated CO₂ Savings
          </span>
        </div>
      </div>
    </footer>
  );
}

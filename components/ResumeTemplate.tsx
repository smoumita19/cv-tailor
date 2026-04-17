import { ResumeData } from "@/lib/types";

const ACCENT = "#1b3a6b"; // deep navy — professional, ATS-safe
const ACCENT_LIGHT = "#e8eef6";

interface ResumeTemplateProps {
  data: ResumeData;
  id?: string;
}

export default function ResumeTemplate({
  data,
  id = "resume-template",
}: ResumeTemplateProps) {
  return (
    <div
      id={id}
      style={{
        fontFamily: "'Georgia', 'Times New Roman', Times, serif",
        backgroundColor: "#ffffff",
        color: "#1a1a1a",
        width: "794px",
        minHeight: "1123px",
        padding: "0",
        boxSizing: "border-box",
        lineHeight: "1.5",
        fontSize: "10.5px",
      }}
    >
      {/* ── Coloured header band ── */}
      <header
        style={{
          backgroundColor: ACCENT,
          padding: "24px 48px 18px",
        }}
      >
        <h1
          style={{
            fontFamily: "'Arial', Helvetica, sans-serif",
            fontSize: "28px",
            fontWeight: "700",
            margin: "0 0 4px 0",
            letterSpacing: "1px",
            textTransform: "uppercase",
            color: "#ffffff",
          }}
        >
          {data.name || "Your Name"}
        </h1>

        {/* Contact row — plain text for ATS */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0",
            fontSize: "9.5px",
            color: "#c8d8ef",
            marginTop: "8px",
          }}
        >
          {[data.email, data.phone, data.location, data.linkedin, data.website]
            .filter(Boolean)
            .map((item, i, arr) => (
              <span key={i} style={{ display: "inline" }}>
                {item}
                {i < arr.length - 1 && (
                  <span style={{ margin: "0 10px", opacity: 0.5 }}>|</span>
                )}
              </span>
            ))}
        </div>
      </header>

      {/* ── Body ── */}
      <div style={{ padding: "20px 48px 32px" }}>
        {/* Summary */}
        {data.summary && (
          <Section
            title="Professional Summary"
            accent={ACCENT}
            accentLight={ACCENT_LIGHT}
          >
            <p
              style={{
                margin: 0,
                color: "#2a2a2a",
                lineHeight: "1.65",
                fontSize: "10.5px",
                fontStyle: "italic",
              }}
            >
              {data.summary}
            </p>
          </Section>
        )}

        {/* Skills */}
        {data.skills?.length > 0 && (
          <Section
            title="Core Technical Skills"
            accent={ACCENT}
            accentLight={ACCENT_LIGHT}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {data.skills.filter(Boolean).map((skill, i) => (
                <span
                  key={i}
                  style={{
                    background: ACCENT_LIGHT,
                    color: ACCENT,
                    border: `1px solid #c0cfe8`,
                    borderRadius: "3px",
                    padding: "2px 8px",
                    fontSize: "9.5px",
                    fontFamily: "'Arial', Helvetica, sans-serif",
                    fontWeight: "600",
                    letterSpacing: "0.2px",
                  }}
                >
                  {skill}
                </span>
              ))}
            </div>
          </Section>
        )}

        {/* Experience */}
        {data.experience?.length > 0 && (
          <Section
            title="Professional Experience"
            accent={ACCENT}
            accentLight={ACCENT_LIGHT}
          >
            {data.experience.map((exp, idx) => (
              <div
                key={exp.id}
                style={{
                  marginBottom: idx < data.experience.length - 1 ? "12px" : 0,
                }}
              >
                {/* Title + dates */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    marginBottom: "1px",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Arial', Helvetica, sans-serif",
                      fontWeight: "700",
                      fontSize: "11px",
                      color: "#111",
                    }}
                  >
                    {exp.title}
                  </span>
                  <span
                    style={{
                      fontFamily: "'Arial', Helvetica, sans-serif",
                      fontSize: "9.5px",
                      color: "#555",
                      whiteSpace: "nowrap",
                      fontStyle: "italic",
                    }}
                  >
                    {exp.startDate} – {exp.endDate}
                  </span>
                </div>
                {/* Company */}
                <div
                  style={{
                    fontFamily: "'Arial', Helvetica, sans-serif",
                    color: ACCENT,
                    fontWeight: "600",
                    fontSize: "10px",
                    marginBottom: "6px",
                  }}
                >
                  {exp.company}
                </div>
                {/* Bullets */}
                {exp.bullets?.filter(Boolean).length > 0 && (
                  <ul
                    style={{ margin: 0, paddingLeft: "18px", color: "#2a2a2a" }}
                  >
                    {exp.bullets.filter(Boolean).map((b, i) => (
                      <li
                        key={i}
                        style={{
                          marginBottom: "2px",
                          lineHeight: "1.4",
                          fontSize: "10px",
                        }}
                      >
                        {b}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </Section>
        )}

        {/* Education */}
        {data.education?.length > 0 && (
          <Section title="Education" accent={ACCENT} accentLight={ACCENT_LIGHT}>
            {data.education.map((edu, idx) => (
              <div
                key={edu.id}
                style={{
                  marginBottom: idx < data.education.length - 1 ? "12px" : 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Arial', Helvetica, sans-serif",
                      fontWeight: "700",
                      fontSize: "11px",
                      color: "#111",
                    }}
                  >
                    {edu.degree}
                    {edu.field ? `, ${edu.field}` : ""}
                  </span>
                  <span
                    style={{
                      fontFamily: "'Arial', Helvetica, sans-serif",
                      fontSize: "9.5px",
                      color: "#555",
                      fontStyle: "italic",
                    }}
                  >
                    {edu.graduationDate}
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: "'Arial', Helvetica, sans-serif",
                    color: ACCENT,
                    fontWeight: "600",
                    fontSize: "10px",
                    marginTop: "1px",
                  }}
                >
                  {edu.institution}
                </div>
                {edu.gpa && (
                  <div
                    style={{
                      fontSize: "9.5px",
                      color: "#555",
                      marginTop: "2px",
                    }}
                  >
                    GPA: {edu.gpa}
                  </div>
                )}
              </div>
            ))}
          </Section>
        )}

        {/* Certifications */}
        {data.certifications?.length > 0 && (
          <Section
            title="Certifications"
            accent={ACCENT}
            accentLight={ACCENT_LIGHT}
          >
            {data.certifications.map((cert, idx) => (
              <div
                key={cert.id}
                style={{
                  marginBottom:
                    idx < data.certifications.length - 1 ? "8px" : 0,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'Arial', Helvetica, sans-serif",
                      fontWeight: "700",
                      fontSize: "10.5px",
                      color: "#111",
                    }}
                  >
                    {cert.name}
                  </span>
                  <span
                    style={{
                      fontSize: "9.5px",
                      color: "#555",
                      fontStyle: "italic",
                    }}
                  >
                    {cert.date}
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: "'Arial', Helvetica, sans-serif",
                    color: ACCENT,
                    fontWeight: "600",
                    fontSize: "10px",
                  }}
                >
                  {cert.issuer}
                </div>
              </div>
            ))}
          </Section>
        )}
      </div>
    </div>
  );
}

function Section({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  accentLight?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ marginBottom: "14px" }}>
      <h2
        style={{
          fontFamily: "'Arial', Helvetica, sans-serif",
          fontSize: "10px",
          fontWeight: "700",
          textTransform: "uppercase",
          letterSpacing: "1.8px",
          color: accent,
          margin: "0 0 8px 0",
          paddingBottom: "4px",
          borderBottom: `1.5px solid ${accent}`,
          width: "100%",
        }}
      >
        {title}
      </h2>
      {children}
    </div>
  );
}

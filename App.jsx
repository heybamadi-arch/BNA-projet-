import { useState, useEffect } from "react";
const API = "http://localhost:5100/api";

const G  = "#1a7a4a";
const GL = "#e8f5ee";
const GD = "#155e38";
const RD = "#b71c1c";
const RL = "#fdecea";

const inputStyle = {
  width: "100%", padding: "10px 14px", borderRadius: 8,
  border: "1.5px solid #e4e4e4", fontSize: 14, outline: "none",
  boxSizing: "border-box", background: "#fafafa", fontFamily: "inherit",
};
const labelStyle = {
  fontSize: 13, color: "#555", marginBottom: 5, display: "block", fontWeight: 600,
};

const TYPES = ["Congé annuel","Congé maladie","Congé exceptionnel","Congé maternité","Congé paternité","Congé sans solde","Reliquat"];
const MONTHS  = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];
const DAYS_SH = ["L","M","M","J","V","S","D"];

// ── Rôles considérés comme "administration" (voient le menu Admin) ──
const ADMIN_ROLES = ["Admin", "Directeur", "Divisionnaire"];

const Icon = ({ d, size = 20, stroke = "currentColor", strokeWidth = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

// ─────────────────────────────────────────────────────────
// Badge : statut "En attente validation supérieure" inclus
// ─────────────────────────────────────────────────────────
const Badge = ({ statut }) => {
  const map = {
    "Approuvée":  { bg: GL,       color: GD,      border: G },
    "Refusée":    { bg: RL,       color: RD,      border: "#ef9a9a" },
    "En attente": { bg: "#fff8e1",color: "#b45309",border: "#fcd34d" },
    "En attente validation supérieure": { bg: "#e3f2fd", color: "#1565c0", border: "#90caf9" },
  };
  const s = map[statut] || map["En attente"];
  return (
    <span style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}`,
      fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20 }}>
      {statut}
    </span>
  );
};

function buildCal(y, m) {
  const first = new Date(y, m, 1).getDay();
  const off   = first === 0 ? 6 : first - 1;
  const days  = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < off; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

function diffDays(a, b) {
  const d1 = new Date(a), d2 = new Date(b);
  if (isNaN(d1) || isNaN(d2) || d2 < d1) return 0;
  return Math.round((d2 - d1) / 86400000) + 1;
}

const NAV_EMPLOYE = [
  { id: "accueil",    label: "Accueil",    icon: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
  { id: "demandes",   label: "Demandes",   icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8" },
  { id: "reliquats",  label: "Reliquats",  icon: "M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" },
  { id: "calendrier", label: "Calendrier", icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" },
  { id: "profil",     label: "Profil",     icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" },
];

const NAV_ADMIN = [
  { id: "admin_dashboard", label: "Tableau de bord", icon: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
  { id: "admin_demandes",  label: "Demandes",        icon: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8" },
  { id: "profil",          label: "Profil",          icon: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" },
];

// ════════════════════════════════════════════════════════
// SIDEBAR
// ════════════════════════════════════════════════════════
function Sidebar({ screen, navigate, user, onLogout }) {
  const isAdmin = ADMIN_ROLES.includes(user?.role);
  const navItems = isAdmin ? NAV_ADMIN : NAV_EMPLOYE;

  return (
    <div style={{ width: 240, background: "white", borderRight: "1px solid #eee",
      display: "flex", flexDirection: "column", minHeight: "100vh",
      position: "fixed", left: 0, top: 0, bottom: 0, zIndex: 10 }}>
      <div style={{ padding: "24px 20px 20px", borderBottom: "1px solid #f0f0f0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ background: isAdmin ? "#7c3aed" : G, borderRadius: 10, width: 38, height: 38,
            display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "white", fontWeight: 900, fontSize: 13 }}>BNA</span>
          </div>
          <div>
            <p style={{ fontWeight: 800, fontSize: 14, margin: 0, color: "#111" }}>
              {isAdmin ? "Administration" : "Gestion Congés"}
            </p>
            <p style={{ fontSize: 11, color: "#999", margin: 0 }}>Banque Nationale d'Algérie</p>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: "16px 12px" }}>
        {navItems.map(item => {
          const active = screen === item.id;
          return (
            <button key={item.id} onClick={() => navigate(item.id)} style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "10px 12px", borderRadius: 8, border: "none", cursor: "pointer",
              background: active ? (isAdmin ? "#f3f0ff" : GL) : "transparent",
              color: active ? (isAdmin ? "#7c3aed" : GD) : "#555",
              fontWeight: active ? 700 : 400, fontSize: 14, marginBottom: 4, textAlign: "left" }}>
              <Icon d={item.icon} size={18}
                stroke={active ? (isAdmin ? "#7c3aed" : G) : "#888"}
                strokeWidth={active ? 2.5 : 1.8} />
              {item.label}
            </button>
          );
        })}

        {!isAdmin && (
          <div style={{ marginTop: 16, padding: "0 4px" }}>
            <button onClick={() => navigate("nouvelle")} style={{ width: "100%", background: G,
              color: "white", border: "none", borderRadius: 8, padding: "10px 12px",
              fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
              <Icon d="M12 5v14M5 12h14" size={16} stroke="white" strokeWidth={2.5} />
              Nouvelle demande
            </button>
          </div>
        )}
      </nav>

      <div style={{ padding: "16px", borderTop: "1px solid #f0f0f0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: "50%",
            background: isAdmin ? "#f3f0ff" : GL,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontWeight: 800, fontSize: 14, color: isAdmin ? "#7c3aed" : GD }}>
            {(user?.nom || user?.email || "?")[0].toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontWeight: 600, fontSize: 13, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {user?.nom || user?.email || "Utilisateur"}
            </p>
            <p style={{ fontSize: 11, color: isAdmin ? "#7c3aed" : "#999", margin: 0, fontWeight: isAdmin ? 700 : 400 }}>
              {isAdmin ? `👑 ${user?.role || "Administrateur"}` : "Employé BNA"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// LOGIN
// ════════════════════════════════════════════════════════
function LoginScreen({ onLogin }) {
  const [email,   setEmail]   = useState("");
  const [pwd,     setPwd]     = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !pwd.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }

    setError("");
    setLoading(true);

    const loginData = {
      identifiant: email.trim(),
      password: pwd.trim()
    };

    try {
      const res = await fetch(`${API}/Utilisateur/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify(loginData),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Identifiant ou mot de passe incorrect.");
        setLoading(false);
        return;
      }

      onLogin({
        id: data.idUtilisateur,
        email: data.identifiant,
        nom: `${data.nom || ""} ${data.prenom || ""}`.trim() || data.identifiant,
        fonction: data.poste || "",
        matricule: data.matricule || "",
        codeStructure: data.codeStructure || "",
        role: data.role || "Employe",
        soldeAnnuel: data.soldeAnnuel ?? 30,
        reliquat: data.reliquat ?? 0,
      });

    } catch (error) {
      console.error("❌ Erreur fetch:", error);
      setError("Impossible de contacter le serveur. Vérifiez que l'API est en cours d'exécution.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f0f2f5", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "white", borderRadius: 16, padding: "40px 36px", width: 420, boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ background: G, borderRadius: 14, width: 60, height: 60,
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <span style={{ color: "white", fontWeight: 900, fontSize: 18 }}>BNA</span>
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#111", margin: "0 0 6px" }}>Gestion de Congés</h1>
          <p style={{ color: "#999", fontSize: 14, margin: 0 }}>Connectez-vous à votre compte</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={labelStyle}>Identifiant</label>
            <input value={email} onChange={e => { setEmail(e.target.value); setError(""); }}
              placeholder="ex: admin" style={inputStyle}
              onKeyDown={e => e.key === "Enter" && submit()} />
          </div>
          <div style={{ position: "relative" }}>
            <label style={labelStyle}>Mot de passe</label>
            <input value={pwd} onChange={e => { setPwd(e.target.value); setError(""); }}
              type={showPwd ? "text" : "password"} placeholder="••••••••"
              onKeyDown={e => e.key === "Enter" && submit()}
              style={{ ...inputStyle, paddingRight: 42 }} />
            <span onClick={() => setShowPwd(!showPwd)}
              style={{ position: "absolute", right: 13, bottom: 11, color: "#ccc", cursor: "pointer" }}>
              <Icon d={showPwd
                ? "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M1 1l22 22"
                : "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"} size={17} />
            </span>
          </div>
          {error && <p style={{ color: RD, fontSize: 12, margin: 0, background: RL, padding: "8px 12px", borderRadius: 6 }}>⚠ {error}</p>}
          <button onClick={submit} disabled={loading}
            style={{ background: loading ? "#aaa" : G, color: "white", border: "none",
              borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer", marginTop: 4 }}>
            {loading ? "Connexion en cours…" : "Se connecter"}
          </button>
        </div>
        <p style={{ color: "#ccc", fontSize: 11, textAlign: "center", marginTop: 24 }}>© 2024 – Banque Nationale d'Algérie</p>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// INTERFACE ADMIN — Tableau de bord
// ════════════════════════════════════════════════════════
function AdminDashboard({ demandes, onGenerateBulletin, currentUser }) {
  const total     = demandes.length;
  const attente   = demandes.filter(d => d.statut === "En attente").length;
  const attenteSup= demandes.filter(d => d.statut === "En attente validation supérieure").length;
  const ok        = demandes.filter(d => d.statut === "Approuvée").length;
  const refus     = demandes.filter(d => d.statut === "Refusée").length;

  // ── GET /api/LeaveRequests/admin/all doit remonter TOUTES les demandes,
  // y compris "En attente validation supérieure" (pas seulement "En attente")
  const enCours = demandes.filter(d => d.statut === "En attente" || d.statut === "En attente validation supérieure");

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#111", margin: "0 0 4px" }}>👑 Tableau de bord Admin</h1>
        <p style={{ color: "#999", fontSize: 14, margin: 0 }}>Gestion de toutes les demandes de congé</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 16, marginBottom: 32 }}>
        <div style={{ background: "linear-gradient(135deg, #7c3aed, #9f67fa)", borderRadius: 14, padding: "24px" }}>
          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 0 8px" }}>Total demandes</p>
          <p style={{ color: "white", fontSize: 40, fontWeight: 900, margin: 0, lineHeight: 1 }}>{total}</p>
        </div>
        <div style={{ background: "#fff8e1", borderRadius: 14, padding: "24px" }}>
          <p style={{ color: "#b45309", fontSize: 32, fontWeight: 900, margin: "0 0 4px", lineHeight: 1 }}>{String(attente).padStart(2,"0")}</p>
          <p style={{ color: "#b45309", fontSize: 13, margin: 0, fontWeight: 500 }}>En attente</p>
        </div>
        <div style={{ background: "#e3f2fd", borderRadius: 14, padding: "24px" }}>
          <p style={{ color: "#1565c0", fontSize: 32, fontWeight: 900, margin: "0 0 4px", lineHeight: 1 }}>{String(attenteSup).padStart(2,"0")}</p>
          <p style={{ color: "#1565c0", fontSize: 13, margin: 0, fontWeight: 500 }}>Validation supérieure</p>
        </div>
        <div style={{ background: GL, borderRadius: 14, padding: "24px" }}>
          <p style={{ color: GD, fontSize: 32, fontWeight: 900, margin: "0 0 4px", lineHeight: 1 }}>{String(ok).padStart(2,"0")}</p>
          <p style={{ color: GD, fontSize: 13, margin: 0, fontWeight: 500 }}>Approuvées</p>
        </div>
        <div style={{ background: RL, borderRadius: 14, padding: "24px" }}>
          <p style={{ color: RD, fontSize: 32, fontWeight: 900, margin: "0 0 4px", lineHeight: 1 }}>{String(refus).padStart(2,"0")}</p>
          <p style={{ color: RD, fontSize: 13, margin: 0, fontWeight: 500 }}>Refusées</p>
        </div>
      </div>

      <h2 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 16px" }}>Demandes en cours</h2>
      {enCours.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: 14, border: "1px solid #f0f0f0" }}>
          <p style={{ fontSize: 40, margin: "0 0 8px" }}>✅</p>
          <p style={{ fontSize: 14, color: "#bbb" }}>Aucune demande en attente</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {enCours.slice(0,5).map(d => (
            <AdminDemandeRow key={d.id} d={d} onAction={null} onGenerateBulletin={onGenerateBulletin} currentUser={currentUser} readOnly />
          ))}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// INTERFACE ADMIN — Liste des demandes avec actions
// ════════════════════════════════════════════════════════
function AdminDemandesScreen({ demandes, onAction, onRefresh, onGenerateBulletin, currentUser, loading }) {
  const [tab,    setTab]    = useState("En attente");
  const [search, setSearch] = useState("");
 const tabs = ["En attente", "Validation supérieure", "Approuvée", "Refusée", "Toutes"];

  const list = demandes
    .filter(d => {
      if (tab === "Toutes") return true;
      if (tab === "Validation supérieure") return d.statut === "En attente validation supérieure";
      return d.statut === tab;
    })
    .filter(d => search === "" ||
      d.nomEmploye?.toLowerCase().includes(search.toLowerCase()) ||
      d.matricule?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Gestion des demandes</h1>
        <button onClick={onRefresh} style={{ background: "white", color: "#7c3aed",
          border: "1.5px solid #7c3aed", borderRadius: 8, padding: "7px 16px",
          fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          🔄 Actualiser
        </button>
      </div>

      <input value={search} onChange={e => setSearch(e.target.value)}
        placeholder="🔍 Rechercher par nom ou matricule…"
        style={{ ...inputStyle, marginBottom: 16, background: "white" }} />

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: tab === t ? "#7c3aed" : "white",
            color: tab === t ? "white" : "#555",
            border: `1.5px solid ${tab === t ? "#7c3aed" : "#e4e4e4"}`,
            borderRadius: 20, padding: "7px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{t}</button>
        ))}
      </div>

      {loading ? <p style={{ color: "#999", textAlign: "center", padding: "2rem" }}>Chargement…</p>
      : list.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: 14 }}>
          <p style={{ fontSize: 40, margin: "0 0 8px" }}>📭</p>
          <p style={{ fontSize: 14, color: "#bbb" }}>Aucune demande</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {list.map(d => (
            <AdminDemandeRow key={d.id} d={d} onAction={onAction} onGenerateBulletin={onGenerateBulletin} currentUser={currentUser} />
          ))}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// AdminDemandeRow
// RBAC :
//  - Admin RH : approuve/refuse les demandes STANDARD, suit (sans agir)
//    les demandes "En attente validation supérieure"
//  - Directeur / Divisionnaire (le "superieurRequis" désigné) : seul rôle
//    autorisé à valider/refuser une demande de délégataire
// ════════════════════════════════════════════════════════
function AdminDemandeRow({ d, onAction, onGenerateBulletin, currentUser, readOnly }) {
  const [loading, setLoading] = useState(false);

  const isPen        = d.statut === "En attente";
  const isPenSup      = d.statut === "En attente validation supérieure";
  const isApprouvee   = d.statut === "Approuvée";

  const isRH               = currentUser?.role === "Admin";
  const isSuperieurConcerne = d.superieurRequis && currentUser?.role === d.superieurRequis;

  const action = async (statut, extra = {}) => {
    if (!onAction) return;
    setLoading(true);
    await onAction(d.id, statut, extra);
    setLoading(false);
  };

  const approuverStandard = () => action("Approuvée", {});
  const refuserStandard   = () => action("Refusée", {});
  const validerSuperieur  = () => action("Approuvée", {});
  const refuserSuperieur  = () => action("Refusée", {});

  return (
    <div style={{ background: "white", border: "1px solid #f0f0f0", borderRadius: 12,
      padding: "16px 20px", display: "flex", flexDirection: "column", gap: 12,
      boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>

      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ width: 42, height: 42, borderRadius: "50%", background: "#f3f0ff",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 800, fontSize: 16, color: "#7c3aed", flexShrink: 0 }}>
          {(d.nomEmploye || "?")[0].toUpperCase()}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
            <p style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>{d.nomEmploye}</p>
            <Badge statut={d.statut} />
            {d.delegataire && (
              <span style={{ background: "#fff3e0", color: "#e65100", border: "1px solid #ffcc80",
                fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 20 }}>
                ⚠️ Délégataire de pouvoir
              </span>
            )}
          </div>
          <p style={{ color: "#999", fontSize: 12, margin: "0 0 2px" }}>
            {d.poste || "—"} · Matricule : {d.matricule}
          </p>
          <p style={{ color: "#555", fontSize: 12, margin: 0 }}>
            <strong>{d.type}</strong> · Du {d.debut} au {d.fin} · {d.jours} jour{d.jours > 1 ? "s" : ""}
          </p>
          {d.motif && <p style={{ color: "#bbb", fontSize: 11, margin: "3px 0 0", fontStyle: "italic" }}>"{d.motif}"</p>}
        </div>

        <div style={{ textAlign: "right", flexShrink: 0, fontSize: 11, color: "#bbb" }}>
          <p style={{ margin: 0 }}>Demandé le</p>
          <p style={{ margin: 0, fontWeight: 600, color: "#999" }}>{d.date_demande}</p>
        </div>

        {/* Demande STANDARD (non délégataire) : boutons réservés à l'Admin RH */}
        {!readOnly && isPen && isRH && (
          <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
            <button onClick={approuverStandard} disabled={loading} style={{
              background: G, color: "white", border: "none", borderRadius: 8,
              padding: "8px 16px", fontSize: 13, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer" }}>
              ✓ Approuver
            </button>
            <button onClick={refuserStandard} disabled={loading} style={{
              background: RL, color: RD, border: `1px solid #ef9a9a`, borderRadius: 8,
              padding: "8px 16px", fontSize: 13, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer" }}>
              ✕ Refuser
            </button>
          </div>
        )}

        {isApprouvee && (
          <button onClick={() => onGenerateBulletin && onGenerateBulletin(d)} style={{
            background: G, color: "white", border: "none", borderRadius: 8,
            padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", flexShrink: 0 }}>
            📄 Générer le bulletin
          </button>
        )}
      </div>

      {/* Cause du congé / intérim — visible dès que la demande est celle d'un délégataire */}
      {d.delegataire && d.causeConge && (
        <div style={{ background: "#fff8f0", border: "1px solid #ffe0b2", borderRadius: 10, padding: "10px 16px" }}>
          <p style={{ margin: 0, fontSize: 12, color: "#e65100" }}>
            <strong>Cause du congé :</strong> {d.causeConge}
          </p>
          {d.responsableInterim && (
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#e65100" }}>
              <strong>Intérim assuré par :</strong> {d.responsableInterim}
            </p>
          )}
        </div>
      )}

      {/* Étape de validation par le supérieur hiérarchique */}
      {isPenSup && (
        <div style={{ background: "#e3f2fd", border: "1px solid #90caf9", borderRadius: 10,
          padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between",
          flexWrap: "wrap", gap: 12 }}>
          <p style={{ margin: 0, fontSize: 13, color: "#1565c0", fontWeight: 600 }}>
            ⚠️ En attente de validation par : {d.superieurRequis}
          </p>

          {!readOnly && isSuperieurConcerne && (
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={validerSuperieur} disabled={loading} style={{
                background: G, color: "white", border: "none", borderRadius: 8,
                padding: "7px 14px", fontSize: 13, fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer" }}>
                ✓ Valider
              </button>
              <button onClick={refuserSuperieur} disabled={loading} style={{
                background: RL, color: RD, border: `1px solid #ef9a9a`, borderRadius: 8,
                padding: "7px 14px", fontSize: 13, fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer" }}>
                ✕ Refuser
              </button>
            </div>
          )}

          {!readOnly && isRH && !isSuperieurConcerne && (
            <span style={{ fontSize: 12, color: "#999", fontStyle: "italic" }}>
              Suivi seul — en attente du {d.superieurRequis}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════
// EMPLOYE — Accueil
// ════════════════════════════════════════════════════════
function AccueilScreen({ demandes, navigate, solde, reliquat, user }) {
  const stats = [
    { label: "En attente", val: demandes.filter(d => d.statut === "En attente" || d.statut === "En attente validation supérieure").length, bg: "#fff8e1", color: "#b45309" },
    { label: "Approuvées", val: demandes.filter(d => d.statut === "Approuvée").length,  bg: GL, color: GD },
    { label: "Refusées",   val: demandes.filter(d => d.statut === "Refusée").length,    bg: RL, color: RD },
  ];
  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, color: "#111", margin: "0 0 4px" }}>Bonjour, {user?.nom || user?.email || "Utilisateur"} 👋</h1>
        <p style={{ color: "#999", fontSize: 14, margin: 0 }}>Bienvenue sur votre espace de gestion des congés</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 16, marginBottom: 32 }}>
        <div style={{ background: `linear-gradient(135deg,${G},#2d9e63)`, borderRadius: 14, padding: "24px" }}>
          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 0 8px" }}>Solde annuel</p>
          <p style={{ color: "white", fontSize: 36, fontWeight: 900, margin: "0 0 2px", lineHeight: 1 }}>{solde}</p>
          <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, margin: 0 }}>jours restants</p>
        </div>
        <div style={{ background: "linear-gradient(135deg,#0e6ba8,#1e88e5)", borderRadius: 14, padding: "24px" }}>
          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 0 8px" }}>Reliquat</p>
          <p style={{ color: "white", fontSize: 36, fontWeight: 900, margin: "0 0 2px", lineHeight: 1 }}>{reliquat}</p>
          <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, margin: 0 }}>jours restants</p>
        </div>
        {stats.map(s => (
          <div key={s.label} style={{ background: s.bg, borderRadius: 14, padding: "24px" }}>
            <p style={{ color: s.color, fontSize: 32, fontWeight: 900, margin: "0 0 4px", lineHeight: 1 }}>{String(s.val).padStart(2,"0")}</p>
            <p style={{ color: s.color, fontSize: 13, margin: 0, fontWeight: 500 }}>{s.label}</p>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Demandes récentes</h2>
        {demandes.length > 0 && <span onClick={() => navigate("demandes")} style={{ color: G, fontSize: 14, cursor: "pointer", fontWeight: 600 }}>Voir tout →</span>}
      </div>
      {demandes.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: 14, border: "1px solid #f0f0f0" }}>
          <p style={{ fontSize: 48, margin: "0 0 12px" }}>📭</p>
          <button onClick={() => navigate("nouvelle")} style={{ background: G, color: "white", border: "none", borderRadius: 8, padding: "10px 24px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>+ Nouvelle demande</button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {demandes.slice(0,4).map(d => <DemandeCard key={d.id} d={d} onClick={() => navigate("detail", d)} />)}
        </div>
      )}
    </div>
  );
}

function DemandeCard({ d, onClick }) {
  const isRel = d.type === "Reliquat";
  return (
    <div onClick={onClick} style={{ background: "white", border: "1px solid #f0f0f0", borderRadius: 12,
      padding: "16px", display: "flex", gap: 12, cursor: "pointer", boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}>
      <div style={{ background: isRel ? "#e8f0ff" : GL, borderRadius: 10, padding: 10,
        color: isRel ? "#2563eb" : G, flexShrink: 0, alignSelf: "flex-start" }}>
        <Icon d={isRel ? "M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"
          : "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"} size={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 6 }}>
          <p style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>{d.type}</p>
          <Badge statut={d.statut} />
        </div>
        <p style={{ color: "#999", fontSize: 12, margin: "0 0 2px" }}>Du {d.debut} au {d.fin}</p>
        <p style={{ color: "#bbb", fontSize: 12, margin: 0 }}>{d.jours} jour{d.jours > 1 ? "s" : ""}</p>
      </div>
    </div>
  );
}

function DemandesScreen({ demandes, navigate, onRefresh, loading }) {
  const [tab, setTab] = useState("Toutes");
  const tabs = ["Toutes","En attente","Approuvées","Refusées"];
  const list = tab === "Toutes" ? demandes
    : tab === "En attente" ? demandes.filter(d => d.statut === "En attente" || d.statut === "En attente validation supérieure")
    : demandes.filter(d => d.statut === tab);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Mes demandes</h1>
        <button onClick={onRefresh} style={{ background: "white", color: G, border: `1.5px solid ${G}`, borderRadius: 8, padding: "7px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>🔄 Actualiser</button>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {tabs.map(t => <button key={t} onClick={() => setTab(t)} style={{ background: tab===t?G:"white", color: tab===t?"white":"#555", border: `1.5px solid ${tab===t?G:"#e4e4e4"}`, borderRadius: 20, padding: "7px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>{t}</button>)}
      </div>
      {loading ? <p style={{ color: "#999", textAlign: "center", padding: "2rem" }}>Chargement…</p>
      : list.length === 0 ? <div style={{ textAlign: "center", padding: "3rem", background: "white", borderRadius: 14 }}><p style={{ fontSize: 40, margin: "0 0 8px" }}>📭</p><p style={{ fontSize: 14, color: "#bbb" }}>Aucune demande</p></div>
      : <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>{list.map(d => <DemandeCard key={d.id} d={d} onClick={() => navigate("detail", d)} />)}</div>}
    </div>
  );
}

function ReliquatsScreen({ demandes, reliquat, reliquatInitial, navigate }) {
  const relDemandes = demandes.filter(d => d.type === "Reliquat");
  const used = relDemandes.filter(d => d.statut === "Approuvée").reduce((a,d)=>a+d.jours,0);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Gestion des Reliquats</h1>
        <button onClick={() => navigate("nouvelle")} style={{ background: G, color: "white", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
          <Icon d="M12 5v14M5 12h14" size={16} stroke="white" strokeWidth={2.5} /> Demander un reliquat
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 28 }}>
        <div style={{ background: "linear-gradient(135deg,#0e6ba8,#1e88e5)", borderRadius: 14, padding: "24px" }}>
          <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 13, margin: "0 0 8px" }}>Reliquat initial</p>
          <p style={{ color: "white", fontSize: 40, fontWeight: 900, margin: 0, lineHeight: 1 }}>{reliquatInitial}</p>
        </div>
        <div style={{ background: RL, borderRadius: 14, padding: "24px" }}>
          <p style={{ color: RD, fontSize: 13, margin: "0 0 8px", fontWeight: 500 }}>Jours utilisés</p>
          <p style={{ color: RD, fontSize: 40, fontWeight: 900, margin: 0, lineHeight: 1 }}>{used}</p>
        </div>
        <div style={{ background: GL, borderRadius: 14, padding: "24px" }}>
          <p style={{ color: GD, fontSize: 13, margin: "0 0 8px", fontWeight: 500 }}>Reliquat restant</p>
          <p style={{ color: GD, fontSize: 40, fontWeight: 900, margin: 0, lineHeight: 1 }}>{reliquat}</p>
        </div>
      </div>
      <div style={{ background: "white", borderRadius: 14, padding: "24px", border: "1px solid #f0f0f0", marginBottom: 24 }}>
        <p style={{ fontWeight: 700, fontSize: 15, margin: "0 0 12px" }}>Progression</p>
        <div style={{ background: "#f0f0f0", borderRadius: 99, height: 12, overflow: "hidden", marginBottom: 6 }}>
          <div style={{ height: "100%", borderRadius: 99, background: "linear-gradient(to right,#0e6ba8,#1e88e5)", width: reliquatInitial>0?`${Math.min(100,(used/reliquatInitial)*100)}%`:"0%" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#999" }}>
          <span>{used} utilisés</span><span>{reliquat} restants / {reliquatInitial} total</span>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// NouvelleDemandeScreen — formulaire employé
// ⚠️ Nouveau : case "Êtes-vous délégataire de pouvoir ?" +
// champs spécifiques (poste de délégation, cause du congé
// obligatoire, responsable de l'intérim) + statut automatique
// ════════════════════════════════════════════════════════
function NouvelleDemandeScreen({ navigate, onRefresh, user, solde, reliquat }) {
  const [type, setType]     = useState(TYPES[0]);
  const [debut, setDebut]   = useState("");
  const [fin, setFin]       = useState("");
  const [motif, setMotif]   = useState("");
  const [errors, setErrors] = useState({});
  const [done, setDone]     = useState(false);
  const [loading, setLoading] = useState(false);
  const [apiErr, setApiErr] = useState("");
  const jours = diffDays(debut, fin);

  // ── Délégation de pouvoir ──
  const [isDelegataire, setIsDelegataire] = useState(false);
  const [posteDelegataire, setPosteDelegataire] = useState("Chef de département");
  const [causeConge, setCauseConge] = useState("");
  const [responsableInterim, setResponsableInterim] = useState("");
  const superieurRequis = posteDelegataire === "Directeur" ? "Divisionnaire" : "Directeur";

  const validate = () => {
    const e = {};
    if (!debut) e.debut = "Requis";
    if (!fin)   e.fin   = "Requis";
    if (debut && fin && new Date(fin) < new Date(debut)) e.fin = "Doit être après le début";
    if (!motif.trim()) e.motif = "Requis";
    if (type === "Congé annuel" && jours > solde) e.fin = `Solde insuffisant (${solde} jours)`;
    if (type === "Reliquat" && jours > reliquat)  e.fin = `Reliquat insuffisant (${reliquat} jours)`;
    if (isDelegataire && !causeConge.trim()) e.causeConge = "Motif détaillé obligatoire pour un délégataire";
    return e;
  };

  const submit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true); setApiErr("");
    try {
      const res = await fetch(`${API}/LeaveRequests`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matricule: user.matricule,
          typeConge: type,
          dateDebut: debut,
          dateFin: fin,
          motif,
          isDelegataire,
          posteDelegataire: isDelegataire ? posteDelegataire : null,
          causeConge: isDelegataire ? causeConge : null,
          responsableInterim: isDelegataire ? responsableInterim : null,
          superieurRequis: isDelegataire ? superieurRequis : null,
        }),
      });
      if (!res.ok) { const err = await res.json().catch(()=>({})); setApiErr(err.message||"Erreur."); setLoading(false); return; }
      setDone(true); onRefresh();
      setTimeout(() => navigate("demandes"), 1800);
    } catch { setApiErr("Impossible de contacter le serveur."); setLoading(false); }
  };

  if (done) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: 400, gap: 16 }}>
      <div style={{ width: 72, height: 72, background: GL, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={G} strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12" /></svg>
      </div>
      <p style={{ fontWeight: 800, fontSize: 20, color: GD, margin: 0, textAlign: "center" }}>
        {isDelegataire ? "Demande soumise ! En attente de validation supérieure." : "Demande soumise !"}
      </p>
    </div>
  );

  const err = key => errors[key] ? <p style={{ color: RD, fontSize: 11, margin: "4px 0 0" }}>⚠ {errors[key]}</p> : null;
  const avail = type === "Reliquat" ? reliquat : type === "Congé annuel" ? solde : null;

  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 24px" }}>Nouvelle demande de congé</h1>
      <div style={{ background: "white", borderRadius: 14, padding: "28px", border: "1px solid #f0f0f0", maxWidth: 700 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

          <div style={{ gridColumn: "span 2" }}>
            <label style={labelStyle}>Type de congé</label>
            <div style={{ position: "relative" }}>
              <select value={type} onChange={e => setType(e.target.value)} style={{ ...inputStyle, appearance: "none", paddingRight: 36 }}>
                {TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
              <span style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#aaa" }}>▾</span>
            </div>
            {type === "Reliquat" && <p style={{ color: "#1565c0", fontSize: 12, margin: "6px 0 0", background: "#e3f2fd", padding: "8px 12px", borderRadius: 6, border: "1px solid #90caf9" }}>ℹ Reliquat disponible : <strong>{reliquat} jours</strong></p>}
          </div>

          <div>
            <label style={labelStyle}>Date de début</label>
            <input type="date" value={debut} onChange={e => { setDebut(e.target.value); setErrors(v=>({...v,debut:""})); }}
              style={{ ...inputStyle, border: `1.5px solid ${errors.debut?"#e53935":"#e4e4e4"}` }} />
            {err("debut")}
          </div>
          <div>
            <label style={labelStyle}>Date de fin</label>
            <input type="date" value={fin} onChange={e => { setFin(e.target.value); setErrors(v=>({...v,fin:""})); }}
              style={{ ...inputStyle, border: `1.5px solid ${errors.fin?"#e53935":"#e4e4e4"}` }} />
            {err("fin")}
          </div>

          <div style={{ gridColumn: "span 2" }}>
            <label style={labelStyle}>Nombre de jours</label>
            <div style={{ display: "flex", gap: 12 }}>
              <div style={{ ...inputStyle, background: "#f3f3f3", color: jours>0?"#111":"#bbb", fontWeight: 600, pointerEvents: "none", flex: 1 }}>{jours>0?`${jours} jour${jours>1?"s":""}`:"—"}</div>
              {avail!==null&&jours>0&&<div style={{ fontSize: 12, color: jours>avail?RD:GD, background: jours>avail?RL:GL, padding: "8px 12px", borderRadius: 8, fontWeight: 600, whiteSpace: "nowrap" }}>{jours<=avail?`✓ ${avail-jours} restants`:`⚠ Dépasse de ${jours-avail}`}</div>}
            </div>
          </div>

          <div style={{ gridColumn: "span 2" }}>
            <label style={labelStyle}>Motif</label>
            <textarea value={motif} onChange={e => { setMotif(e.target.value); setErrors(v=>({...v,motif:""})); }}
              rows={3} placeholder="Raison de la demande…" style={{ ...inputStyle, resize: "vertical", border: `1.5px solid ${errors.motif?"#e53935":"#e4e4e4"}` }} />
            {err("motif")}
          </div>

          {/* ── Case à cocher délégataire de pouvoir ── */}
          <div style={{ gridColumn: "span 2" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 600, color: "#333", cursor: "pointer", background: "#faf9fc", border: "1px solid #ece7f7", borderRadius: 10, padding: "12px 16px" }}>
              <input type="checkbox" checked={isDelegataire}
                onChange={e => setIsDelegataire(e.target.checked)}
                style={{ width: 17, height: 17, accentColor: "#7c3aed", cursor: "pointer" }} />
              Êtes-vous délégataire de pouvoir ?
            </label>
          </div>

          {/* ── Formulaire complémentaire si délégataire ── */}
          {isDelegataire && (
            <>
              <div>
                <label style={labelStyle}>Poste de délégation</label>
                <select value={posteDelegataire} onChange={e => setPosteDelegataire(e.target.value)} style={inputStyle}>
                  <option>Chef de département</option>
                  <option>Directeur</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Responsable de l'intérim (si applicable)</label>
                <input value={responsableInterim} onChange={e => setResponsableInterim(e.target.value)}
                  placeholder="Nom du responsable assurant la continuité" style={inputStyle} />
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <label style={labelStyle}>Cause / motif détaillé du congé <span style={{ color: RD }}>*</span></label>
                <textarea value={causeConge} onChange={e => { setCauseConge(e.target.value); setErrors(v=>({...v,causeConge:""})); }}
                  rows={3} placeholder="Motif détaillé, obligatoire pour un délégataire de pouvoir…"
                  style={{ ...inputStyle, resize: "vertical", border: `1.5px solid ${errors.causeConge?"#e53935":"#e4e4e4"}` }} />
                {err("causeConge")}
              </div>
              <div style={{ gridColumn: "span 2" }}>
                <p style={{ color: "#1565c0", fontSize: 12, margin: 0, background: "#e3f2fd", padding: "8px 12px", borderRadius: 6, border: "1px solid #90caf9" }}>
                  ℹ Cette demande nécessitera la validation de : <strong>{superieurRequis}</strong>
                </p>
              </div>
            </>
          )}

          {apiErr && <div style={{ gridColumn: "span 2" }}><p style={{ color: RD, background: RL, padding: "10px 14px", borderRadius: 8, fontSize: 13 }}>⚠ {apiErr}</p></div>}
          <div style={{ gridColumn: "span 2" }}>
            <button onClick={submit} disabled={loading} style={{ background: loading?"#aaa":G, color: "white", border: "none", borderRadius: 8, padding: "13px 32px", fontSize: 15, fontWeight: 700, cursor: loading?"not-allowed":"pointer" }}>
              {loading ? "Envoi en cours…" : "Soumettre la demande"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// DetailScreen (employé) — le bulletin n'est disponible
// qu'une fois la demande au statut "Approuvée"
// ════════════════════════════════════════════════════════
function DetailScreen({ demande, navigate, user, solde, reliquat, onBulletin }) {
  if (!demande) return null;
  const isRef = demande.statut==="Refusée", isPen = demande.statut==="En attente" || demande.statut === "En attente validation supérieure";
  const bulletinDisponible = demande.statut === "Approuvée";
  return (
    <div>
      <button onClick={() => navigate("demandes")} style={{ background: "none", border: "none", cursor: "pointer", color: G, fontSize: 14, fontWeight: 600, marginBottom: 20, padding: 0, display: "flex", alignItems: "center", gap: 4 }}>
        <Icon d="M15 18l-6-6 6-6" size={18} /> Retour
      </button>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={{ background: "white", borderRadius: 14, padding: "24px", border: "1px solid #f0f0f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <Badge statut={demande.statut} />
            <button
              onClick={() => bulletinDisponible && onBulletin(demande)}
              disabled={!bulletinDisponible}
              title={!bulletinDisponible ? "Le bulletin ne peut être généré qu'après validation finale de la demande" : ""}
              style={{ background: "white",
                color: bulletinDisponible ? G : "#bbb",
                border: `1.5px solid ${bulletinDisponible ? G : "#ddd"}`,
                borderRadius: 8, padding: "7px 14px", fontSize: 12, fontWeight: 700,
                cursor: bulletinDisponible ? "pointer" : "not-allowed" }}>
              📄 Bulletin
            </button>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 800, margin: "0 0 4px" }}>{demande.type}</h2>
          <p style={{ color: "#999", fontSize: 14, margin: "0 0 20px" }}>Du {demande.debut} au {demande.fin} · {demande.jours} jour{demande.jours>1?"s":""}</p>
          {!bulletinDisponible && (
            <p style={{ color: "#1565c0", fontSize: 12, margin: "0 0 16px", background: "#e3f2fd", padding: "8px 12px", borderRadius: 6, border: "1px solid #90caf9" }}>
              ℹ {demande.statut === "En attente validation supérieure"
                  ? `En attente de validation par : ${demande.superieurRequis || "le supérieur hiérarchique"}`
                  : "Le bulletin sera disponible après approbation de la demande."}
            </p>
          )}
          {demande.delegataire && demande.causeConge && (
            <p style={{ color: "#e65100", fontSize: 12, margin: "0 0 16px", background: "#fff8f0", padding: "8px 12px", borderRadius: 6, border: "1px solid #ffe0b2" }}>
              <strong>Cause du congé :</strong> {demande.causeConge}
            </p>
          )}
          {[["Date de demande",demande.date_demande],["Motif",demande.motif||"—"],["Pièce jointe","Aucun document"]].map(([k,v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f5f5f5", fontSize: 14, gap: 12 }}>
              <span style={{ color: "#999" }}>{k}</span><span style={{ color: "#333", fontWeight: 500, textAlign: "right" }}>{v}</span>
            </div>
          ))}
        </div>
        <div style={{ background: "white", borderRadius: 14, padding: "24px", border: "1px solid #f0f0f0" }}>
          <p style={{ fontWeight: 700, fontSize: 16, margin: "0 0 20px" }}>Historique</p>
          {[
            { dot: G, label: "Demandée", info: demande.date_demande },
            { dot: isPen?"#f59e0b":isRef?RD:G, label: demande.statut, info: demande.date_action||"En attente de traitement…" },
          ].map((h,i,arr) => (
            <div key={i} style={{ display: "flex", gap: 14, marginBottom: i<arr.length-1?24:0 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 14, flexShrink: 0 }}>
                <div style={{ width: 12, height: 12, borderRadius: "50%", background: h.dot, border: "2px solid white", boxShadow: `0 0 0 2px ${h.dot}44` }} />
                {i<arr.length-1&&<div style={{ width: 2, flex: 1, background: "#e4e4e4", marginTop: 4 }} />}
              </div>
              <div>
                <p style={{ fontWeight: 600, fontSize: 14, margin: "0 0 3px" }}>{h.label}</p>
                <p style={{ color: "#aaa", fontSize: 13, margin: 0 }}>{h.info}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CalendrierScreen({ demandes }) {
  const today = new Date();
  const [year, setYear]   = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const cells = buildCal(year, month);
  const sets  = { "Approuvée": new Set(), "En attente": new Set(), "Refusée": new Set() };
  demandes.forEach(d => {
    const p1=d.debut.split("/"),p2=d.fin.split("/");
    const s=new Date(`${p1[2]}-${p1[1]}-${p1[0]}`),e=new Date(`${p2[2]}-${p2[1]}-${p2[0]}`);
    for(let dt=new Date(s);dt<=e;dt.setDate(dt.getDate()+1)){
      if(dt.getFullYear()===year&&dt.getMonth()===month) sets[d.statut]?.add(dt.getDate());
    }
  });
  const prev=()=>{if(month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1);};
  const next=()=>{if(month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1);};
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 24px" }}>Calendrier des congés</h1>
      <div style={{ background: "white", borderRadius: 14, padding: "28px", border: "1px solid #f0f0f0", maxWidth: 700 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <button onClick={prev} style={{ background: "none", border: "none", cursor: "pointer", color: "#555", fontSize: 24 }}>‹</button>
          <p style={{ fontWeight: 800, fontSize: 18, margin: 0 }}>{MONTHS[month]} {year}</p>
          <button onClick={next} style={{ background: "none", border: "none", cursor: "pointer", color: "#555", fontSize: 24 }}>›</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", marginBottom: 8 }}>
          {DAYS_SH.map((d,i)=><div key={i} style={{ textAlign:"center",fontSize:12,color:"#bbb",fontWeight:700,padding:"4px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 }}>
          {cells.map((d,i)=>{
            if(!d) return <div key={i}/>;
            const isToday=d===today.getDate()&&month===today.getMonth()&&year===today.getFullYear();
            const isApp=sets["Approuvée"].has(d),isPen=sets["En attente"].has(d),isRef=sets["Refusée"].has(d);
            let bg="transparent",color="#333";
            if(isToday){bg=G;color="white";}else if(isApp){bg=GL;color=GD;}else if(isPen){bg="#fff8e1";color="#b45309";}else if(isRef){bg=RL;color=RD;}
            return <div key={i} style={{ textAlign:"center",padding:"10px 0",borderRadius:8,background:bg }}><span style={{ fontSize:14,fontWeight:isToday?800:400,color }}>{d}</span></div>;
          })}
        </div>
      </div>
    </div>
  );
}

function ProfilScreen({ user, onLogout, solde, reliquat }) {
  const isAdmin = ADMIN_ROLES.includes(user?.role);
  return (
    <div>
      <h1 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 24px" }}>Mon profil</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, maxWidth: 700 }}>
        <div style={{ background: "white", borderRadius: 14, padding: "28px", border: "1px solid #f0f0f0", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: isAdmin?"#f3f0ff":GL,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 900,
            color: isAdmin?"#7c3aed":GD, marginBottom: 16 }}>
            {(user?.nom || user?.email || "?")[0].toUpperCase()}
          </div>
          <p style={{ fontWeight: 800, fontSize: 18, margin: "0 0 4px" }}>{user?.nom || user?.email || "Utilisateur"}</p>
          <p style={{ color: isAdmin?"#7c3aed":"#999", fontSize: 13, margin: "0 0 20px", fontWeight: isAdmin?700:400 }}>
            {isAdmin ? `👑 ${user?.role}` : user?.fonction || "Employé BNA"}
          </p>
          <button onClick={onLogout} style={{ background: RL, color: RD, border: "1px solid #ef9a9a", borderRadius: 8, padding: "10px 24px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
            Se déconnecter
          </button>
        </div>
        <div style={{ background: "white", borderRadius: 14, padding: "28px", border: "1px solid #f0f0f0" }}>
          <p style={{ fontWeight: 700, fontSize: 16, margin: "0 0 16px" }}>Informations</p>
          {[
            ["Identifiant",   user?.email || "—"],
            ["Rôle",          user?.role || "Employé"],
            ["Matricule",     user?.matricule || "—"],
            ["Structure",     user?.codeStructure || "—"],
            ...(!isAdmin ? [["Solde annuel",`${solde} jours`],["Reliquat",`${reliquat} jours`]] : []),
          ].map(([k,v],i,arr)=>(
            <div key={k} style={{ display:"flex",justifyContent:"space-between",padding:"10px 0",borderBottom:i<arr.length-1?"1px solid #f5f5f5":"none",fontSize:14 }}>
              <span style={{ color:"#999" }}>{k}</span>
              <span style={{ fontWeight:600,color:k==="Rôle"&&isAdmin?"#7c3aed":"#333" }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// BULLETIN — repli sur les infos de la demande quand il est
// généré depuis l'interface admin (pas d'objet "user" complet)
// ════════════════════════════════════════════════════════
function BulletinConge({ demande, user, soldeAnnuel, reliquatRestant, onClose }) {
  const today = new Date();
  const pad = n => String(n).padStart(2,"0");
  const dateStr = `${pad(today.getDate())}/${pad(today.getMonth()+1)}/${today.getFullYear()}`;
  const isRel   = demande.type === "Reliquat";
  const droitC  = isRel ? 0 : demande.jours;
  const droitR  = isRel ? demande.jours : 0;
  const soldeR  = isRel ? 0 : Math.max(0, soldeAnnuel - demande.jours);
  const reliqR  = isRel ? Math.max(0, reliquatRestant - demande.jours) : reliquatRestant;

  const handlePrint = () => {
    const content = document.getElementById("bulletin-print-area").innerHTML;
    const win = window.open("","_blank","width=800,height=900");
    win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Bulletin</title>
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:13px;padding:30px}@media print{button{display:none}}</style>
    </head><body>${content}</body></html>`);
    win.document.close(); win.focus();
    setTimeout(()=>{win.print();win.close();},500);
  };

  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(0,0,0,0.55)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:"20px",overflowY:"auto" }}>
      <div style={{ background:"white",borderRadius:16,width:"100%",maxWidth:780,boxShadow:"0 8px 40px rgba(0,0,0,0.22)",overflow:"hidden" }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 24px",background:"#f8f9fa",borderBottom:"1px solid #eee" }}>
          <span style={{ fontWeight:700,fontSize:15,color:"#111" }}>📄 Bulletin de Congé</span>
          <div style={{ display:"flex",gap:10 }}>
            <button onClick={handlePrint} style={{ background:G,color:"white",border:"none",borderRadius:8,padding:"9px 20px",fontSize:13,fontWeight:700,cursor:"pointer" }}>🖨 Imprimer</button>
            <button onClick={onClose} style={{ background:"#f0f0f0",color:"#555",border:"none",borderRadius:8,padding:"9px 16px",fontSize:13,fontWeight:600,cursor:"pointer" }}>Fermer</button>
          </div>
        </div>
        <div style={{ padding:"32px 40px",overflowY:"auto",maxHeight:"75vh" }}>
          <div id="bulletin-print-area">
            <div style={{ fontFamily:"Arial,sans-serif",color:"#000",maxWidth:680,margin:"0 auto" }}>
              <div style={{ display:"flex",justifyContent:"space-between",marginBottom:8 }}>
                <div style={{ display:"flex",alignItems:"center",gap:10 }}>
                  <div style={{ width:48,height:48,border:"2px solid #1a7a4a",borderRadius:6,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:13,color:"#1a7a4a" }}>BNA</div>
                  <div><div style={{ fontWeight:700,fontSize:13 }}>Direction Développement Etudes et Projet</div><div style={{ fontSize:12 }}>D.D.E.P « 125 »</div></div>
                </div>
                <div style={{ fontSize:12 }}>Baba Hassen le : <strong>{dateStr}</strong></div>
              </div>
              <div style={{ border:"2px solid #000",textAlign:"center",padding:"8px 0",margin:"14px 0",fontSize:16,fontWeight:"bold",letterSpacing:1 }}>Bulletin de congé</div>
              {[
                ["NOM & PRENOM", user?.nom || demande.nomEmploye || "—"],
                ["ADRESSE", user?.adresse || "—"],
                ["N° TELEPHONE", user?.telephone || "—"],
                ["FONCTION", user?.fonction || demande.poste || "—"],
                ["AFFECTATION", user?.codeStructure || "—"],
                ["RELIQUAT", `${reliquatRestant+(isRel?demande.jours:0)} Jours`],
                ["DROIT AU CONGE", `${droitC+droitR} jours`],
                ["DATE DE DEPART", demande.debut],
                ["DATE DE REPRISE", demande.fin],
                ["SOIT POUR", `${demande.jours} Jours`],
                ["CONGE RESTANT", `${soldeR} Jours`],
                ["RELIQUAT RESTANT", `${reliqR} Jours`],
              ].map(([l,v])=>(
                <div key={l} style={{ display:"flex",marginBottom:6,fontSize:13 }}>
                  <span style={{ fontWeight:"bold",minWidth:180,flexShrink:0 }}>{l}</span>
                  <span style={{ borderBottom:"1px solid #999",flex:1,paddingLeft:4,fontWeight:600 }}>: {v}</span>
                </div>
              ))}
              <div style={{ display:"flex",justifyContent:"space-between",marginTop:36 }}>
                {["L'INTERESSE(E)","LE CHEF DE\nDEPARTEMENT","LA DIRECTRICE"].map(sig=>(
                  <div key={sig} style={{ textAlign:"center",fontSize:12,fontWeight:"bold",width:"30%" }}>
                    {sig.split("\n").map((l,i)=><div key={i}>{l}</div>)}
                    <div style={{ marginTop:50,borderTop:"1px solid #000" }}></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════
// APP ROOT
// ════════════════════════════════════════════════════════
export default function App() {
  const [user,          setUser]          = useState(null);
  const [screen,        setScreen]        = useState("accueil");
  const [detail,        setDetail]        = useState(null);
  const [demandes,      setDemandes]      = useState([]);
  const [adminDemandes, setAdminDemandes] = useState([]);
  const [bulletin,      setBulletin]      = useState(null);
  const [loading,       setLoading]       = useState(false);

  const navigate = (s, d = null) => { setScreen(s); if (d) setDetail(d); };

  // ── Directeur / Divisionnaire voient aussi l'interface Admin
  // (pour pouvoir valider les demandes de délégataires) ──
  const isAdmin = ADMIN_ROLES.includes(user?.role);

  const chargerDemandes = async (matricule) => {
    if (!matricule) return;
    setLoading(true);
    try {
      const res = await fetch(`${API}/LeaveRequests/${matricule}`);
      if (res.ok) setDemandes(await res.json());
    } catch (error) {
      console.error("Erreur chargement demandes:", error);
    } finally { setLoading(false); }
  };
const tabs = ["En attente", "Validation supérieure", "Approuvées", "Refusées", "Toutes"];
  const chargerDemandesAdmin = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/LeaveRequests`);
      if (res.ok) setAdminDemandes(await res.json());
    } catch (error) {
      console.error("Erreur chargement demandes admin:", error);
    } finally { setLoading(false); }
  };

  const chargerEmploye = async (matricule) => {
    if (!matricule) return;
    try {
      const res = await fetch(`${API}/Employe/${matricule}`);
      if (res.ok) {
        const emp = await res.json();
        setUser(prev => ({ ...prev, soldeAnnuel: emp.soldeAnnuel, reliquat: emp.reliquat }));
      }
    } catch (error) {
      console.error("Erreur chargement employé:", error);
    }
  };

  const handleAction = async (id, statut, extra = {}) => {
    try {
      const res = await fetch(`${API}/LeaveRequests/${id}/statut`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statut, ...extra }),
      });
      if (res.ok) {
        await chargerDemandesAdmin();
        if (Object.keys(extra).length) {
          setAdminDemandes(prev => prev.map(d => d.id === id ? { ...d, statut, ...extra } : d));
        }
      }
    } catch (error) {
      console.error("Erreur action:", error);
    }
  };

  const handleGenerateBulletinAdmin = (d) => setBulletin({ ...d, viaAdmin: true });

  useEffect(() => {
    if (!user) return;
    if (isAdmin) {
      chargerDemandesAdmin();
      setScreen("admin_dashboard");
    } else {
      chargerDemandes(user.matricule);
      chargerEmploye(user.matricule);
      setScreen("accueil");
    }
  }, [user?.email]);

  const soldeInit = user?.soldeAnnuel ?? 30;
  const reliqInit = user?.reliquat    ?? 0;
  const solde     = Math.max(0, soldeInit - demandes.filter(d=>d.statut==="Approuvée"&&d.type==="Congé annuel").reduce((a,d)=>a+d.jours,0));
  const reliquat  = Math.max(0, reliqInit - demandes.filter(d=>d.statut==="Approuvée"&&d.type==="Reliquat").reduce((a,d)=>a+d.jours,0));

  const handleLogin  = (u) => setUser(u);
  const handleLogout = () => { setUser(null); setDemandes([]); setAdminDemandes([]); setScreen("accueil"); };
  const handleRefresh = () => {
    if (isAdmin) chargerDemandesAdmin();
    else { chargerDemandes(user.matricule); chargerEmploye(user.matricule); }
  };

  if (!user) return <LoginScreen onLogin={handleLogin} />;

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      {bulletin && (
        <BulletinConge
          demande={bulletin}
          user={bulletin.viaAdmin ? null : user}
          soldeAnnuel={bulletin.viaAdmin ? (bulletin.soldeApresValidation ?? 0) : solde}
          reliquatRestant={bulletin.viaAdmin ? (bulletin.reliquatApresValidation ?? 0) : reliquat}
          onClose={() => setBulletin(null)}
        />
      )}
      <Sidebar screen={screen} navigate={navigate} user={user} onLogout={handleLogout} />
      <div style={{ marginLeft: 240, flex: 1, padding: "32px 36px", background: "#f0f2f5", minHeight: "100vh" }}>

        {isAdmin && screen === "admin_dashboard" && <AdminDashboard demandes={adminDemandes} onGenerateBulletin={handleGenerateBulletinAdmin} currentUser={user} />}
        {isAdmin && screen === "admin_demandes"  && <AdminDemandesScreen demandes={adminDemandes} onAction={handleAction} onRefresh={handleRefresh} onGenerateBulletin={handleGenerateBulletinAdmin} currentUser={user} loading={loading} />}

        {!isAdmin && screen === "accueil"    && <AccueilScreen    demandes={demandes} navigate={navigate} solde={solde} reliquat={reliquat} user={user} />}
        {!isAdmin && screen === "demandes"   && <DemandesScreen   demandes={demandes} navigate={navigate} onRefresh={handleRefresh} loading={loading} />}
        {!isAdmin && screen === "reliquats"  && <ReliquatsScreen  demandes={demandes} reliquat={reliquat} reliquatInitial={reliqInit} navigate={navigate} />}
        {!isAdmin && screen === "nouvelle"   && <NouvelleDemandeScreen navigate={navigate} onRefresh={handleRefresh} user={user} solde={solde} reliquat={reliquat} />}
        {!isAdmin && screen === "calendrier" && <CalendrierScreen demandes={demandes} />}
        {!isAdmin && screen === "detail"     && <DetailScreen     demande={detail} navigate={navigate} user={user} solde={solde} reliquat={reliquat} onBulletin={setBulletin} />}

        {screen === "profil" && <ProfilScreen user={user} onLogout={handleLogout} solde={solde} reliquat={reliquat} />}
      </div>
    </div>
  );
}
import type { Profile } from "./progression";

const PROJECT_URL = "https://rrhulffyvltogdbbagir.supabase.co";
const API_KEY = "sb_publishable_zYunuTczRdpR804RxUXnNA_Q3mfNe4n";
const SESSION_KEY = "spike-auth-session";

export interface AuthUser { id: string; email?: string; }
interface AuthSession { access_token: string; refresh_token: string; expires_at: number; }
interface AuthResponse { access_token?: string; refresh_token?: string; expires_in?: number; expires_at?: number; user?: AuthUser; id?: string; email?: string; }
export interface SignUpResult { user: AuthUser; needsEmailConfirmation: boolean; }

function readSession(): AuthSession | null {
  try { const value = JSON.parse(localStorage.getItem(SESSION_KEY) || "null") as AuthSession | null; return value?.access_token && value.refresh_token ? value : null; }
  catch { return null; }
}
function storeSession(data: AuthResponse): AuthSession {
  if (!data.access_token || !data.refresh_token) throw new Error("Session de connexion invalide.");
  const session: AuthSession = { access_token: data.access_token, refresh_token: data.refresh_token, expires_at: data.expires_at ?? Math.floor(Date.now()/1000) + (data.expires_in ?? 3600) };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
function clearSession() { try { localStorage.removeItem(SESSION_KEY); } catch { /* stockage indisponible */ } }
function headers(token?: string) { return { apikey: API_KEY, Authorization: `Bearer ${token || API_KEY}`, "Content-Type": "application/json" }; }
async function responseError(response: Response): Promise<Error> {
  const data = await response.json().catch(() => ({})) as { message?: string; msg?: string; error_description?: string; error?: string; };
  return new Error(data.message || data.msg || data.error_description || data.error || `Erreur serveur (${response.status}).`);
}
async function refreshSession(session: AuthSession): Promise<AuthSession> {
  const response = await fetch(`${PROJECT_URL}/auth/v1/token?grant_type=refresh_token`, { method:"POST", headers:headers(), body:JSON.stringify({ refresh_token:session.refresh_token }) });
  if (!response.ok) { clearSession(); throw await responseError(response); }
  return storeSession(await response.json() as AuthResponse);
}
async function validSession(): Promise<AuthSession> {
  const session = readSession();
  if (!session) throw new Error("Connecte-toi pour synchroniser ta progression.");
  if (session.expires_at <= Math.floor(Date.now()/1000) + 60) return refreshSession(session);
  return session;
}
async function fetchUser(session: AuthSession): Promise<AuthUser> {
  const response = await fetch(`${PROJECT_URL}/auth/v1/user`, { headers:headers(session.access_token) });
  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<AuthUser>;
}

export async function restoreAccount(): Promise<AuthUser | null> {
  let session = readSession();
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const accessToken = hash.get("access_token");
  const refreshToken = hash.get("refresh_token");
  if (accessToken && refreshToken) {
    session = storeSession({ access_token:accessToken, refresh_token:refreshToken, expires_in:Number(hash.get("expires_in") || 3600) });
    if (hash.get("type") === "recovery") {
      const params = new URLSearchParams(window.location.search);
      params.set("recovery", "1");
      window.history.replaceState({}, document.title, window.location.pathname + (params.toString() ? `?${params}` : ""));
    } else {
      window.history.replaceState({}, document.title, window.location.pathname + window.location.search);
    }
  }
  if (!session) return null;
  try {
    if (session.expires_at <= Math.floor(Date.now()/1000) + 60) session = await refreshSession(session);
    return await fetchUser(session);
  } catch { clearSession(); return null; }
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const response = await fetch(`${PROJECT_URL}/auth/v1/token?grant_type=password`, { method:"POST", headers:headers(), body:JSON.stringify({ email:email.trim(), password }) });
  if (!response.ok) throw await responseError(response);
  const data = await response.json() as AuthResponse;
  storeSession(data);
  return data.user || await fetchUser(readSession()!);
}

export async function signUp(email: string, password: string): Promise<SignUpResult> {
  const response = await fetch(`${PROJECT_URL}/auth/v1/signup?redirect_to=${encodeURIComponent("https://redhabile.github.io/Spike-protocol/")}`, {
    method:"POST", headers:headers(),
    body:JSON.stringify({ email:email.trim(), password, options:{ emailRedirectTo:"https://redhabile.github.io/Spike-protocol/" } }),
  });
  if (!response.ok) throw await responseError(response);
  const data = await response.json() as AuthResponse;
  if (data.access_token && data.refresh_token) storeSession(data);
  // Supabase REST /signup can return the user fields at the top level,
  // rather than wrapping them in a "user" property.
  const user = data.user || (data.id ? { id:data.id, email:data.email } : null);
  if (!user) throw new Error("Réponse inattendue de Supabase. Réessaie dans quelques instants.");
  return { user, needsEmailConfirmation:!data.access_token };
}


export async function requestPasswordReset(email: string): Promise<void> {
  const redirect = "https://redhabile.github.io/Spike-protocol/?recovery=1";
  const response = await fetch(`${PROJECT_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(redirect)}`, {
    method:"POST", headers:headers(), body:JSON.stringify({ email:email.trim() }),
  });
  if (!response.ok) throw await responseError(response);
}

export async function updateAccountPassword(password: string): Promise<void> {
  if (password.length < 8) throw new Error("Le mot de passe doit contenir au moins 8 caractères.");
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/auth/v1/user`, {
    method:"PUT", headers:headers(session.access_token), body:JSON.stringify({ password }),
  });
  if (!response.ok) throw await responseError(response);
}


export async function resendConfirmationEmail(email: string): Promise<void> {
  const response = await fetch(`${PROJECT_URL}/auth/v1/resend?redirect_to=${encodeURIComponent("https://redhabile.github.io/Spike-protocol/")}`, {
    method:"POST", headers:headers(),
    body:JSON.stringify({ type:"signup", email:email.trim(), options:{ emailRedirectTo:"https://redhabile.github.io/Spike-protocol/" } }),
  });
  if (!response.ok) throw await responseError(response);
}

export async function signOut(): Promise<void> {
  const session = readSession();
  try { if (session) await fetch(`${PROJECT_URL}/auth/v1/logout`, { method:"POST", headers:headers(session.access_token) }); } catch { /* la session locale doit aussi pouvoir être fermée hors ligne */ }
  finally { clearSession(); }
}

export async function linkCloudPlaytime(guestPlayerId: string, accountId: string, playerName: string): Promise<void> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/link_spike_playtime_to_account`, {
    method: "POST",
    headers: headers(session.access_token),
    body: JSON.stringify({ p_guest_player_id: guestPlayerId, p_account_id: accountId, p_player_name: playerName }),
  });
  if (!response.ok) throw await responseError(response);
}

export async function loadCloudProfile(userId: string): Promise<Profile | null> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/player_profiles?select=profile&user_id=eq.${encodeURIComponent(userId)}&limit=1`, { headers:headers(session.access_token) });
  if (!response.ok) throw await responseError(response);
  const rows = await response.json() as { profile?: Profile }[];
  return rows[0]?.profile || null;
}

export async function purchaseSpikeItem(kind: "skin" | "trail", itemId: string): Promise<Profile> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/purchase_spike_item`, {
    method: "POST",
    headers: headers(session.access_token),
    body: JSON.stringify({ p_kind: kind, p_item_id: itemId }),
  });
  if (!response.ok) throw await responseError(response);
  return await response.json() as Profile;
}

export interface SpikeRunReward {
  xp_total: number;
  credits_total: number;
  xp_earned: number;
  credits_earned: number;
}

export async function beginSpikeRun(): Promise<string> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/begin_spike_run`, {
    method: "POST",
    headers: headers(session.access_token),
    body: JSON.stringify({}),
  });
  if (!response.ok) throw await responseError(response);
  const runId = await response.json() as string;
  if (typeof runId !== "string" || !runId) throw new Error("Session de partie invalide.");
  return runId;
}

export async function finishSpikeRun(runId: string, score: number, shards: number, seconds: number): Promise<SpikeRunReward> {
  if (!runId) throw new Error("Session de partie manquante.");
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/finish_spike_run`, {
    method: "POST",
    headers: headers(session.access_token),
    body: JSON.stringify({
      p_run_id: runId,
      p_score: Math.max(0, Math.floor(score)),
      p_shards: Math.max(0, Math.floor(shards)),
      p_seconds: Math.max(0, Math.floor(seconds)),
    }),
  });
  if (!response.ok) throw await responseError(response);
  const rows = await response.json() as SpikeRunReward[];
  const reward = Array.isArray(rows) ? rows[0] : undefined;
  if (!reward || !Number.isFinite(reward.xp_total) || !Number.isFinite(reward.credits_total)) {
    throw new Error("Récompense serveur invalide.");
  }
  return reward;
}

export async function saveCloudProfile(userId: string, profile: Profile): Promise<void> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/player_profiles?on_conflict=user_id`, {
    method:"POST",
    headers:{ ...headers(session.access_token), Prefer:"resolution=merge-duplicates,return=minimal" },
    body:JSON.stringify({ user_id:userId, profile, updated_at:new Date().toISOString() }),
  });
  if (!response.ok) throw await responseError(response);
}


export interface AdminRecord { source:"score"|"playtime"; player_id:string; player_name:string; value:string; email:string|null; }

export async function fetchAdminRecords(code:string):Promise<AdminRecord[]> {
  const session=await validSession();
  const response=await fetch(PROJECT_URL+"/functions/v1/spike-admin",{method:"POST",headers:{...headers(session.access_token)},body:JSON.stringify({code,operation:"list_records"})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.error||"Erreur admin ("+response.status+").");
  return data.records as AdminRecord[];
}

export async function runAdminAction(input:{code:string;email?:string;operation:"credits"|"credits_reset"|"xp"|"xp_reset"|"skin_add"|"skin_remove"|"skin_all"|"skin_remove_all"|"trail_add"|"trail_remove"|"trail_all"|"trail_remove_all"|"reset_inventory"|"warning_create"|"update_publish";amount?:number;skin?:string;trail?:string;reason?:string;title?:string;content?:string}):Promise<{success:boolean;player?:string;profile?:{xp:number;credits:number;unlockedSkins:string[];unlockedTrails?:string[]};error?:string}> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/functions/v1/spike-admin`, {
    method:"POST",
    headers:{...headers(session.access_token)},
    body:JSON.stringify(input),
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(data.error || `Erreur admin (${response.status}).`);
  return data;
}


export interface SpikeUsernameWarning { reason: string; previous_name: string | null; created_at: string; }

export async function getMySpikeWarning(): Promise<SpikeUsernameWarning | null> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/get_my_spike_warning`, {
    method: "POST", headers: headers(session.access_token), body: "{}",
  });
  if (!response.ok) throw await responseError(response);
  return await response.json() as SpikeUsernameWarning | null;
}

export async function getMySpikeName(): Promise<string | null> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/get_my_spike_name`, {
    method:"POST", headers:headers(session.access_token), body:"{}",
  });
  if (!response.ok) throw await responseError(response);
  return await response.json() as string | null;
}

export async function claimSpikeName(name: string): Promise<string> {
  const session = await validSession();
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/claim_spike_name`, {
    method:"POST", headers:headers(session.access_token),
    body:JSON.stringify({ p_player_name:name }),
  });
  if (!response.ok) throw await responseError(response);
  return await response.json() as string;
}


async function getClaimedName(session: AuthSession): Promise<string> {
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/get_my_spike_name`, {
    method: "POST", headers: headers(session.access_token), body: "{}",
  });
  if (!response.ok) throw await responseError(response);
  const name = await response.json() as string | null;
  if (!name) throw new Error("Choisis ton pseudo de compte avant de publier un record.");
  return name;
}

export async function submitSpikeScore(score: number, accountId: string): Promise<void> {
  if (!Number.isFinite(score) || score <= 0) return;
  const session = await validSession();
  const user = await fetchUser(session);
  if (!accountId || user.id !== accountId) throw new Error("Le compte connecté ne correspond pas au joueur.");
  const playerName = await getClaimedName(session);
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/submit_spike_score`, {
    method: "POST", headers: headers(session.access_token),
    body: JSON.stringify({ p_player_id: user.id, p_player_name: playerName, p_score: Math.floor(score) }),
  });
  if (!response.ok) throw await responseError(response);
}

export async function submitSpikePlaytime(seconds: number, accountId: string): Promise<void> {
  const safeSeconds = Math.floor(seconds);
  if (!Number.isFinite(safeSeconds) || safeSeconds < 1) return;
  const session = await validSession();
  const user = await fetchUser(session);
  if (!accountId || user.id !== accountId) throw new Error("Le compte connecté ne correspond pas au joueur.");
  const playerName = await getClaimedName(session);
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/submit_spike_playtime`, {
    method: "POST", headers: headers(session.access_token),
    body: JSON.stringify({ p_player_id: user.id, p_player_name: playerName, p_seconds: Math.min(safeSeconds, 3600) }),
  });
  if (!response.ok) throw await responseError(response);
}

export interface SpikeUpdateNote { id: string; title: string; content: string; created_at: string; }

export async function loadLatestSpikeUpdate(): Promise<SpikeUpdateNote | null> {
  const response = await fetch(`${PROJECT_URL}/rest/v1/spike_update_notes?select=id,title,content,created_at&published=eq.true&order=created_at.desc&limit=1`, {
    headers: headers(),
  });
  if (!response.ok) throw await responseError(response);
  const rows = await response.json() as SpikeUpdateNote[];
  return rows[0] || null;
}

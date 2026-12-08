/* Aether OS Supabase client. Configure supabase/config.js first.
   Only the Supabase project URL and publishable/anon key belong in the browser. */
(function () {
  "use strict";
  const config = window.AETHER_SUPABASE_CONFIG || {};
  let client = null;

  function ready() {
    if (client) return client;
    if (!window.supabase || !config.url || !config.anonKey ||
        config.url.includes("YOUR_PROJECT") || config.anonKey.includes("YOUR_PUBLIC")) {
      throw new Error("Aether backend isn't configured. Add your Supabase URL and public anon key in supabase/config.js.");
    }
    client = window.supabase.createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return client;
  }
  async function userOrThrow() {
    const { data, error } = await ready().auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error("Please sign in first.");
    return data.user;
  }

  window.AetherBackend = {
    isConfigured() {
      return !!(window.supabase && config.url && config.anonKey &&
        !config.url.includes("YOUR_PROJECT") && !config.anonKey.includes("YOUR_PUBLIC"));
    },
    client: ready,
    async signUp({ email, password, username }) {
      const name = String(username || "").trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(name)) throw new Error("Username must be 3–24 letters, numbers, or underscores.");
      return ready().auth.signUp({ email, password, options: { data: { username: name } } });
    },
    async signIn(email, password) { return ready().auth.signInWithPassword({ email, password }); },
    async signOut() { return ready().auth.signOut(); },
    async getSession() { return ready().auth.getSession(); },
    async getProfile() {
      const user = await userOrThrow();
      return ready().from("profiles").select("id,username,created_at").eq("id", user.id).single();
    },
    async findMailbox(username) {
      const name = String(username || "").trim().toLowerCase().replace(/\.aether\.mail$/, "");
      if (!/^[a-z0-9_]{3,24}$/.test(name)) throw new Error("Enter a valid Aether Mail username.");
      return ready().from("profiles").select("id,username").eq("username", name).single();
    },
    async saveAppState(appKey, data) {
      const user = await userOrThrow();
      if (!["notes", "tasks", "settings"].includes(appKey)) throw new Error("Unsupported app state key.");
      return ready().from("app_state").upsert({ owner_id: user.id, app_key: appKey, data, updated_at: new Date().toISOString() });
    },
    async loadAppState(appKey) {
      const user = await userOrThrow();
      if (!["notes", "tasks", "settings"].includes(appKey)) throw new Error("Unsupported app state key.");
      return ready().from("app_state").select("data,updated_at").eq("owner_id", user.id).eq("app_key", appKey).maybeSingle();
    },
    async uploadFile(file) {
      const user = await userOrThrow();
      const safeName = String(file.name).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || "upload";
      const path = user.id + "/" + crypto.randomUUID() + "-" + safeName;
      const storage = ready().storage.from("aether-files");
      const uploaded = await storage.upload(path, file, { contentType: file.type || "application/octet-stream", upsert: false });
      if (uploaded.error) throw uploaded.error;
      const record = await ready().from("user_files").insert({
        owner_id: user.id, file_name: file.name, storage_path: path,
        content_type: file.type || null, size_bytes: file.size
      }).select().single();
      if (record.error) {
        await storage.remove([path]);
        throw record.error;
      }
      return record;
    },
    async listFiles() {
      const user = await userOrThrow();
      return ready().from("user_files").select("id,file_name,storage_path,content_type,size_bytes,created_at").eq("owner_id", user.id).order("created_at", { ascending: false });
    },
    async createDownloadUrl(path, expiresIn = 60) {
      const user = await userOrThrow();
      if (!String(path).startsWith(user.id + "/")) throw new Error("That file doesn't belong to your account.");
      return ready().storage.from("aether-files").createSignedUrl(path, expiresIn);
    },
    async sendMail(toUsername, subject, body) {
      const user = await userOrThrow();
      const recipient = await this.findMailbox(toUsername);
      if (recipient.error) throw recipient.error;
      return ready().from("mail_messages").insert({
        sender_id: user.id, recipient_id: recipient.data.id,
        subject: String(subject || "").slice(0, 200), body: String(body || "").slice(0, 20000)
      });
    },
    async listMail() {
      const user = await userOrThrow();
      return ready().from("mail_messages").select("id,sender_id,recipient_id,subject,body,created_at")
        .or("sender_id.eq." + user.id + ",recipient_id.eq." + user.id).order("created_at", { ascending: false });
    },
    async uploadVideo(file, title, description = "", visibility = "private") {
      const user = await userOrThrow();
      if (!file.type.startsWith("video/")) throw new Error("Choose a video file.");
      const path = user.id + "/" + crypto.randomUUID() + "-" + String(file.name).replace(/[^a-zA-Z0-9._-]/g, "_");
      const upload = await ready().storage.from("aether-videos").upload(path, file, { contentType: file.type });
      if (upload.error) throw upload.error;
      const row = await ready().from("videos").insert({
        owner_id: user.id, title: String(title).trim().slice(0,160),
        description: String(description).slice(0,3000), storage_path: path,
        visibility: visibility === "public" ? "public" : "private"
      }).select().single();
      if (row.error) {
        await ready().storage.from("aether-videos").remove([path]);
        throw row.error;
      }
      return row;
    }
  };
})();

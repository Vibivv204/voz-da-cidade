
(() => {
  const cfg = window.VOZ_CONFIG || {};
  const configured = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    cfg.SUPABASE_URL.startsWith("https://") &&
    !cfg.SUPABASE_URL.includes("COLE_AQUI") &&
    !cfg.SUPABASE_ANON_KEY.includes("COLE_AQUI");

  let visibleLimit = 3;
  let supabase = null, currentUser = null, posts = [], authMode = "login";

  const $ = id => document.getElementById(id);

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));

  const toast = msg => {
    const el = $("toast");
    el.textContent = msg;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 2800);
  };

  const dateLabel = d =>
    new Intl.DateTimeFormat("pt-BR", {
      day:"2-digit", month:"short", year:"numeric"
    }).format(new Date(d));

  if (configured && window.supabase) {
    supabase = window.supabase.createClient(
      cfg.SUPABASE_URL,
      cfg.SUPABASE_ANON_KEY
    );
  }

  function setAuthUI() {
    $("loginOpen").classList.toggle("hidden", !!currentUser);
    $("signupOpen").classList.toggle("hidden", !!currentUser);
    $("logoutBtn").classList.toggle("hidden", !currentUser);
    $("adminOpen").classList.toggle(
      "hidden",
      !(currentUser && currentUser.is_admin)
    );
  }

  async function loadUser() {
    if (!supabase) return;

    const { data: { session } } = await supabase.auth.getSession();

    if (session) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("display_name,is_admin")
        .eq("id", session.user.id)
        .maybeSingle();

      currentUser = {
        ...session.user,
        is_admin: !!profile?.is_admin,
        display_name: profile?.display_name
      };
    } else {
      currentUser = null;
    }

    setAuthUI();
  }

  async function loadPosts() {
    if (!supabase) {
      posts = [];

      $("postsGrid").innerHTML =
        '<div class="loading-card">O site ainda não está conectado ao serviço de publicações. Configure a conexão antes de divulgar o endereço.</div>';

      $("emptyState").classList.add("hidden");
      $("statPosts").textContent = "0";
      $("statSupport").textContent = "0";
      $("statResolved").textContent = "0";
      $("showAllWrap").classList.add("hidden");
      return;
    }

    const { data, error } = await supabase
      .from("posts")
      .select("id,title,category,neighborhood,description,photo_url,support_count,status,created_at")
      .in("status", ["approved", "resolved"])
      .order("created_at", { ascending: false });

    if (error) {
      $("postsGrid").innerHTML =
        '<div class="loading-card">Não foi possível carregar as publicações. Confira a configuração do Supabase.</div>';
      return;
    }

    posts = data || [];
    renderPosts();
  }

  function renderPosts() {
    const q = $("searchInput").value.trim().toLowerCase();
    const cat = $("categoryFilter").value;
    const status = $("statusFilter").value;

    const filtered = posts.filter(p =>
      (!q || (p.title + " " + p.description + " " + p.neighborhood).toLowerCase().includes(q)) &&
      (!cat || p.category === cat) &&
      (!status || (status === "resolved" ? p.status === "resolved" : p.status !== "resolved"))
    );

    const shown = filtered.slice(0, visibleLimit);

    $("postsGrid").innerHTML = shown.map(p => `
      <article class="post-card">
        <div class="post-photo">
          <img src="${esc(p.photo_url)}" alt="Foto enviada pela comunidade" loading="lazy">
        </div>
        <div class="post-body">
          <div class="post-meta">
            <span class="tag">${esc(p.category)}</span>
            <span class="post-date">${dateLabel(p.created_at)}</span>
          </div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.description)}</p>
          <div class="post-location">⌖ ${esc(p.neighborhood)}</div>
          <div class="post-footer">
            <button class="support-btn" data-support="${esc(p.id)}">
              ♡ Apoiar · ${Number(p.support_count) || 0}
            </button>
            <span class="status ${p.status === "resolved" ? "resolved" : ""}">
              ${p.status === "resolved" ? "✓ Resolvido" : "Em acompanhamento"}
            </span>
          </div>
        </div>
      </article>
    `).join("");

    const none = filtered.length === 0;

    $("emptyState").classList.toggle("hidden", !none);

    $("emptyState").querySelector("h3").textContent =
      posts.length === 0 ? "Ainda não há publicações" : "Nenhuma publicação encontrada";

    $("emptyState").querySelector("p").textContent =
      posts.length === 0
        ? "Quando alguém compartilhar um problema real da cidade, ele aparecerá aqui."
        : "Tente mudar os filtros para encontrar outros registros.";

    $("statPosts").textContent = posts.length;

    $("statSupport").textContent = posts.reduce(
      (n, p) => n + (Number(p.support_count) || 0), 0
    );

    $("statResolved").textContent =
      posts.filter(p => p.status === "resolved").length;

    $("showAllWrap").classList.toggle("hidden", filtered.length <= 3);

    $("showAllBtn").textContent =
      visibleLimit >= filtered.length
        ? "Mostrar menos"
        : "Ver todas as publicações";

    document.querySelectorAll("[data-support]").forEach(b => {
      b.addEventListener("click", () => supportPost(b.dataset.support));
    });
  }

  async function supportPost(id) {
    if (!currentUser) {
      openAuth("login");
      toast("Entre na sua conta para apoiar.");
      return;
    }

    const { error } = await supabase.rpc("support_post", {
      target_post_id: id
    });

    if (error) {
      toast(error.message.includes("duplicate")
        ? "Você já apoiou esta publicação."
        : "Não foi possível registrar seu apoio.");
    } else {
      toast("Apoio registrado!");
      loadPosts();
    }
  }

  function openAuth(mode) {
    authMode = mode;

    $("authTitle").textContent =
      mode === "login" ? "Acesse sua conta" : "Crie sua conta";

    $("authSubtitle").textContent =
      mode === "login"
        ? "Entre para publicar e apoiar melhorias."
        : "Participe da comunidade Voz da Cidade.";

    $("authSubmit").textContent =
      mode === "login" ? "Entrar" : "Criar conta";

    $("nameWrap").classList.toggle("hidden", mode === "login");

    $("authSwitch").innerHTML =
      mode === "login"
        ? 'Ainda não tem conta? <button type="button" id="switchAuth">Criar conta</button>'
        : 'Já tem uma conta? <button type="button" id="switchAuth">Entrar</button>';

    $("authMessage").textContent = "";
    $("authDialog").showModal();

    $("switchAuth").onclick = () =>
      openAuth(mode === "login" ? "signup" : "login");
  }

  async function authSubmit(e) {
    e.preventDefault();

    if (!supabase) {
      toast("Configure o Supabase para ativar as contas.");
      return;
    }

    const email = $("email").value.trim();
    const password = $("password").value;

    $("authSubmit").disabled = true;
    $("authMessage").textContent = "Aguarde...";

    let result;

    if (authMode === "login") {
      result = await supabase.auth.signInWithPassword({
        email,
        password
      });
    } else {
      result = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            display_name: $("displayName").value.trim()
          },
          emailRedirectTo:
            window.location.origin + window.location.pathname
        }
      });
    }

    $("authSubmit").disabled = false;

    if (result.error) {
      $("authMessage").textContent = result.error.message;
      return;
    }

    if (authMode === "signup" && !result.data.session) {
      $("authMessage").textContent =
        "Conta criada! Confira seu e-mail para confirmar o cadastro. Depois, volte para esta página e entre na sua conta.";
      return;
    }

    $("authDialog").close();
    await loadUser();
    toast("Acesso realizado!");
  }

  async function createPost(e) {
    e.preventDefault();

    if (!supabase) {
      $("postMessage").textContent =
        "Para publicar de verdade, configure o Supabase seguindo o README.";
      return;
    }

    if (!currentUser) {
      $("reportDialog").close();
      openAuth("login");
      toast("Entre na sua conta antes de publicar.");
      return;
    }

    const file = $("postPhoto").files[0];

    if (!file) {
      $("postMessage").textContent =
        "Adicione uma foto real do problema para publicar.";
      return;
    }

    if (
      file &&
      (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024)
    ) {
      $("postMessage").textContent =
        "Use JPG, PNG ou WEBP de até 5 MB.";
      return;
    }

    $("publishBtn").disabled = true;
    $("postMessage").textContent = "Enviando publicação...";

    let photo_url = null;

    if (file) {
      const ext =
        file.type === "image/png" ? "png" :
        file.type === "image/webp" ? "webp" : "jpg";

      const path = `${currentUser.id}/${crypto.randomUUID()}.${ext}`;

      const up = await supabase.storage
        .from("post-photos")
        .upload(path, file, {
          contentType: file.type,
          upsert: false
        });

      if (up.error) {
        $("postMessage").textContent =
          "Erro ao enviar foto: " + up.error.message;
        $("publishBtn").disabled = false;
        return;
      }

      photo_url = supabase.storage
        .from("post-photos")
        .getPublicUrl(path).data.publicUrl;
    }

    const payload = {
      user_id: currentUser.id,
      title: $("postTitle").value.trim(),
      category: $("postCategory").value,
      neighborhood: $("postNeighborhood").value.trim(),
      description: $("postDescription").value.trim(),
      photo_url,
      status: "pending"
    };

    const { error } = await supabase.from("posts").insert(payload);

    $("publishBtn").disabled = false;

    if (error) {
      $("postMessage").textContent =
        "Não foi possível enviar: " + error.message;
      return;
    }

    $("reportForm").reset();
    $("reportDialog").close();
    toast("Enviado para análise. Obrigado por participar!");
    loadPosts();
  }

  async function openAdmin() {
    if (!currentUser?.is_admin) return;

    $("adminDialog").showModal();
    $("adminList").textContent = "Carregando...";

    const { data, error } = await supabase
      .from("posts")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: true });

    if (error) {
      $("adminList").textContent = "Erro ao carregar.";
      return;
    }

    $("adminList").innerHTML = data.length
      ? data.map(p => `
          <div class="admin-row">
            <h4>${esc(p.title)} — ${esc(p.neighborhood)}</h4>
            <p>${esc(p.category)} · ${esc(p.description)}</p>
            <div class="admin-actions">
              <button class="approve" data-review="${p.id}" data-status="approved">Aprovar</button>
              <button data-review="${p.id}" data-status="rejected">Rejeitar</button>
            </div>
          </div>
        `).join("")
      : "Nenhuma publicação aguardando análise.";

    document.querySelectorAll("[data-review]").forEach(b => {
      b.onclick = async () => {
        const { error } = await supabase
          .from("posts")
          .update({ status: b.dataset.status })
          .eq("id", b.dataset.review);

        if (error) {
          toast("Não foi possível atualizar.");
        } else {
          toast("Publicação atualizada.");
          openAdmin();
          loadPosts();
        }
      };
    });
  }

  document.querySelectorAll("[data-close]").forEach(b => {
    b.onclick = () => $(b.dataset.close).close();
  });

  ["reportOpen", "reportOpen2", "reportOpen3"].forEach(id => {
    $(id).onclick = () => {
      if (!currentUser && supabase) {
        openAuth("login");
        toast("Entre para registrar um problema.");
      } else {
        $("reportDialog").showModal();
      }
    };
  });

  $("loginOpen").onclick = () => openAuth("login");
  $("signupOpen").onclick = () => openAuth("signup");

  $("logoutBtn").onclick = async () => {
    if (supabase) await supabase.auth.signOut();
    currentUser = null;
    setAuthUI();
    toast("Você saiu da conta.");
  };

  $("authForm").onsubmit = authSubmit;
  $("reportForm").onsubmit = createPost;
  $("adminOpen").onclick = openAdmin;

  ["searchInput", "categoryFilter", "statusFilter"].forEach(id => {
    $(id).addEventListener(
      id === "searchInput" ? "input" : "change",
      () => {
        visibleLimit = 3;
        renderPosts();
      }
    );
  });

  $("showAllBtn").onclick = () => {
    visibleLimit = visibleLimit >= posts.length ? 3 : posts.length;
    renderPosts();
  };

  if (supabase) {
    supabase.auth.onAuthStateChange(() => {
      setTimeout(async () => {
        await loadUser();
      }, 0);
    });
  }

  loadUser().then(loadPosts);
})();

<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Admin · Twin Jewels</title>
    <link
      href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Poppins:wght@400;500;600&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="css/style.css" />
  </head>
  <body>
    <div class="wrap" id="adm" style="padding: 30px 20px"></div>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>
    <script src="js/config.js"></script>
    <script src="js/app.js"></script>
    <script>
      (async () => {
        await loadMe();
        layout("admin");
        const A = $("#adm");
        const email = (u) => (u.includes("@") ? u : u.trim() + ADMIN_EMAIL_DOMAIN);
        function loginView() {
          A.innerHTML = `<form id="lf" class="formbox">
<div class="f">
<h2>Admin login</h2>
<input id="lu" placeholder="User ID" required>
<input id="lp" type="password" placeholder="Password" required>
<button class="btn">Login</button>
</div>
</form>`;
          $("#lf").onsubmit = async (e) => {
            e.preventDefault();
            const r = await sb.auth.signInWithPassword({
              email: email($("#lu").value),
              password: $("#lp").value,
            });
            if (r.error) return toast("Wrong ID or password");
            await loadMe();
            profile?.role === "admin"
              ? dash()
              : (await sb.auth.signOut(), toast("This account is not an admin"));
          };
        }
        let tab = "p",
          cat = "";
        async function dash() {
          A.innerHTML = `<h2 class="title">Admin Dashboard</h2>
<div class="tabs">
<button class="btn" data-t="p">Products</button>
<button class="btn" data-t="o">Orders</button>
<button class="btn" data-t="m">Messages</button>
<button class="btn" data-t="r">Reviews</button>
<button class="btn ghost" onclick="logout()">Logout</button>
<a class="btn" href="reports.html">Reports</a>
</div>
<div id="tb">
</div>`;
          $$(".tabs [data-t]").forEach(
            (b) =>
              (b.onclick = () => {
                tab = b.dataset.t;
                show();
              }),
          );
          show();
        }
        async function show() {
          $$(".tabs [data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === tab));
          const T = $("#tb");
          if (tab === "p") {
            const { data: cats } = await sb.from("categories").select("*");
            const { data } = await sb
              .from("products")
              .select("*, categories(name)")
              .order("id", { ascending: false });
            const list = cat ? data.filter((p) => p.category_id === +cat) : data;
            T.innerHTML = `<form id="pf" class="formbox" style="max-width:none;margin:0 0 24px">
<div class="f" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
<h3 style="grid-column:1/-1">Add product</h3>
<input id="pn" placeholder="Name" required>
<select id="pc">${cats.map((c) => `<option value="${c.id}" ${String(c.id) === cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
<select id="pa">
<option value="women">Women</option>
<option value="men">Men</option>
<option value="unisex">Unisex</option>
</select>
<input id="pp" type="number" min="0" placeholder="Price (Rs.)" required>
<input id="ps" type="number" min="0" placeholder="Stock qty" required>
<input id="pi" placeholder="Instagram link (optional)">
<input id="pd" placeholder="Description" style="grid-column:1/-1">
<div style="grid-column:1/-1">
<label>Image (upload)</label>
<input id="pf2" type="file" accept="image/*" required>
</div>
<button class="btn">Add product</button>
</div>
</form>
<p style="margin:0 0 12px">
<label>Show category: <select id="fc" onchange="pickCat(this.value)">
<option value="">All categories</option>${cats.map((c) => `<option value="${c.id}" ${String(c.id) === cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select>
</label> (${list.length} items)</p>
<table>
<tr>
<th>
</th>
<th>Name</th>
<th>Type</th>
<th>For</th>
<th>Price</th>
<th>Stock</th>
<th>
</th>
</tr>${list
              .map(
                (p) => `<tr>
<td>
<img src="${esc(p.image_url)}">
</td>
<td>${esc(p.name)}</td>
<td>${p.categories?.name || ""}</td>
<td>${p.audience}</td>
<td>${money(p.price)}</td>
<td>
<input type="number" min="0" value="${p.stock}" style="width:80px" onchange="setStock(${p.id},this.value)">
</td>
<td>
<button class="btn" onclick="delP(${p.id})">Remove</button>
</td>
</tr>`,
              )
              .join("")}</table>`;
            $("#pf").onsubmit = async (e) => {
              e.preventDefault();
              const f = $("#pf2").files[0],
                path = Date.now() + "-" + f.name.replace(/[^\w.]/g, "_");
              const up = await sb.storage.from("product-images").upload(path, f);
              if (up.error) return toast(up.error.message);
              const { error } = await sb
                .from("products")
                .insert({
                  name: $("#pn").value,
                  category_id: +$("#pc").value,
                  audience: $("#pa").value,
                  price: +$("#pp").value,
                  stock: +$("#ps").value,
                  description: $("#pd").value,
                  instagram_url: $("#pi").value || null,
                  image_url: sb.storage.from("product-images").getPublicUrl(path).data.publicUrl,
                });
              toast(error ? error.message : "Product added");
              if (!error) {
                cat = $("#pc").value;
                show();
              }
            };
          }
          if (tab === "o") {
            const { data } = await sb
              .from("orders")
              .select("*, order_items(product_name,quantity), payments(method,status,reference)")
              .order("id", { ascending: false });
            T.innerHTML = `<table>
<tr>
<th>#</th>
<th>Customer</th>
<th>Items</th>
<th>Payment</th>
<th>Total</th>
<th>Status</th>
</tr>${
              data
                .map(
                  (o) => `<tr>
<td>${o.id}</td>
<td>${esc(o.full_name)}<br>
<small>${esc(o.phone)}<br>${esc(o.address)}, ${esc(o.city)}</small>
</td>
<td>${o.order_items.map((i) => esc(i.product_name) + " ×" + i.quantity).join("<br>")}</td>
<td>${o.payments?.[0]?.method || ""}<br>
<small>${o.payments?.[0]?.status || ""} ${esc(o.payments?.[0]?.reference || "")}</small>
</td>
<td>${money(o.total)}</td>
<td>
<select onchange="setSt(${o.id},this.value)">${["Pending", "Shipped", "Delivered", "Cancelled"].map((s) => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select>
</td>
</tr>`,
                )
                .join("") || "<tr><td>No orders yet</td></tr>"
            }</table>`;
          }
          if (tab === "m") {
            const { data } = await sb
              .from("support_messages")
              .select("*")
              .order("id", { ascending: false });
            T.innerHTML = `<table>
<tr>
<th>From</th>
<th>Message</th>
<th>Date</th>
</tr>${data
              .map(
                (m) => `<tr>
<td>${esc(m.name)}<br>${esc(m.email)}</td>
<td>${esc(m.message)}</td>
<td>${new Date(m.created_at).toLocaleDateString()}</td>
</tr>`,
              )
              .join("")}</table>`;
          }
          if (tab === "r") {
            const { data } = await sb.from("reviews").select("*").order("id", { ascending: false });
            T.innerHTML = `<table>
<tr>
<th>Name</th>
<th>Rating</th>
<th>Comment</th>
<th>Status</th>
<th>
</th>
</tr>${data
              .map(
                (r) => `<tr>
<td>${esc(r.reviewer_name)}</td>
<td>${stars(r.rating)}</td>
<td>${esc(r.comment)}</td>
<td>${r.approved ? "Shown" : "Waiting"}</td>
<td>
<button class="btn" onclick="approve(${r.id},${!r.approved})">${r.approved ? "Hide" : "Approve"}</button> <button class="btn" onclick="delR(${r.id})">Delete</button>
</td>
</tr>`,
              )
              .join("")}</table>`;
          }
        }
        async function setStock(id, v) {
          const { error } = await sb.from("products").update({ stock: +v }).eq("id", id);
          toast(error ? error.message : "Stock updated");
        }
        async function delP(id) {
          if (!confirm("Remove this product?")) return;
          const { data, error } = await sb.from("products").delete().eq("id", id).select();
          toast(
            error ? error.message : data.length ? "Removed" : "Not removed. Log in as admin again.",
          );
          show();
        }
        async function setSt(id, s) {
          const { error } = await sb.from("orders").update({ status: s }).eq("id", id);
          toast(error ? error.message : "Status updated");
        }
        async function delR(id) {
          if (!confirm("Delete this review?")) return;
          const { error } = await sb.from("reviews").delete().eq("id", id);
          toast(error ? error.message : "Review deleted");
          show();
        }
        async function approve(id, v) {
          const { error } = await sb.from("reviews").update({ approved: v }).eq("id", id);
          toast(error ? error.message : v ? "Review is now on the website" : "Review hidden");
          show();
        }
        function pickCat(v) {
          cat = v;
          show();
        }
        // buttons in the tables use onclick="...", so these functions must be global
        Object.assign(window, { setStock, delP, setSt, delR, approve, pickCat });
        profile?.role === "admin" ? dash() : loginView();
      })();
    </script>
  </body>
</html>

const sr = document.querySelector("#sr-n");
if (sr) {
  const pct = (v) => (v * 100).toFixed(1) + "%",
    num = (v) => v.toLocaleString("en-GB"),
    gbp = (v) => "£" + (v >= 1000 ? (v / 1000).toFixed(1) + "K" : v.toFixed(0));
  fetch("/assets/stockroom-data.json")
    .then((r) => {
      if (!r.ok) throw new Error();
      return r.json();
    })
    .then((d) => {
      const cs = document.querySelector("#sr-cat"),
        zs = document.querySelector("#sr-zone");
      d.categories.forEach((c, i) => cs.add(new Option(c, i)));
      d.zones.forEach((z, i) => zs.add(new Option(z, i)));
      const rows = d.rows.map((r) => ({
        id: r[0],
        cat: r[1],
        zone: r[2],
        stock: r[3],
        target: r[4],
        h: r[5],
        so: r[6],
        pick: r[7],
        pop: r[8],
      }));
      rows.forEach((r) => {
        r.hold = r.stock * r.h;
        r.excess = Math.max(r.stock - r.target, 0) * r.h;
      });
      function bars(id, items, fmt) {
        const max = Math.max(...items.map((x) => x.v), 1e-9);
        document.querySelector(id).innerHTML =
          items
            .map(
              (x) =>
                '<div class="rd-bar" title="' +
                num(x.n) +
                ' SKUs"><span>' +
                x.c +
                '</span><span class="rd-track"><span class="rd-fill" style="width:' +
                ((x.v / max) * 100).toFixed(1) +
                '%"></span></span><strong>' +
                fmt(x.v) +
                '<span class="sr-only">, ' +
                num(x.n) +
                " SKUs</span></strong></div>",
            )
            .join("") || '<p class="caption">No SKUs in this view.</p>';
      }
      function group(v, key, names, fn) {
        return names
          .map((c, i) => {
            const g = v.filter((r) => r[key] === i);
            return { c, n: g.length, v: g.length ? fn(g) : 0 };
          })
          .filter((x) => x.n > 0);
      }
      function render() {
        const c = cs.value === "" ? null : +cs.value,
          z = zs.value === "" ? null : +zs.value,
          v = rows.filter((r) => (c === null || r.cat === c) && (z === null || r.zone === z)),
          n = v.length;
        const hold = v.reduce((a, r) => a + r.hold, 0),
          ex = v.reduce((a, r) => a + r.excess, 0);
        document.querySelector("#sr-n").textContent = num(n);
        document.querySelector("#sr-so").textContent = n ? pct(v.filter((r) => r.so > 0).length / n) : "—";
        document.querySelector("#sr-ex").textContent = hold ? pct(ex / hold) : "—";
        document.querySelector("#sr-pick").textContent = n
          ? (v.reduce((a, r) => a + r.pick, 0) / n).toFixed(1) + " s"
          : "—";
        bars(
          "#sr-so-cat",
          group(v, "cat", d.categories, (g) => g.filter((r) => r.so > 0).length / g.length),
          pct,
        );
        bars(
          "#sr-ex-cat",
          group(v, "cat", d.categories, (g) => g.reduce((a, r) => a + r.excess, 0)),
          gbp,
        );
        bars(
          "#sr-pick-zone",
          group(v, "zone", d.zones, (g) => g.reduce((a, r) => a + r.pick, 0) / g.length),
          (x) => x.toFixed(1) + " s",
        );
        let corr = "—";
        if (n > 2) {
          const mx = v.reduce((a, r) => a + r.pop, 0) / n,
            my = v.reduce((a, r) => a + r.pick, 0) / n;
          let sxy = 0,
            sx = 0,
            sy = 0;
          v.forEach((r) => {
            const a = r.pop - mx,
              b = r.pick - my;
            sxy += a * b;
            sx += a * a;
            sy += b * b;
          });
          corr = (sxy / Math.sqrt(sx * sy)).toFixed(2);
          if (corr > 0) corr = "+" + corr;
        }
        document.querySelector("#sr-corr").textContent = corr;
        document.querySelector("#sr-rows").innerHTML =
          v
            .filter((r) => r.excess > 0 && r.so === 0)
            .sort((a, b) => b.excess - a.excess)
            .slice(0, 8)
            .map(
              (r) =>
                "<tr><td>" +
                r.id +
                "</td><td>" +
                d.categories[r.cat] +
                "</td><td>" +
                d.zones[r.zone] +
                "</td><td>" +
                num(r.stock) +
                "</td><td>" +
                r.target.toFixed(0) +
                "</td><td>£" +
                r.excess.toFixed(0) +
                "</td></tr>",
            )
            .join("") || '<tr><td colspan="6">No candidates in this view.</td></tr>';
        document.querySelector("#sr-status").textContent =
          (c === null && z === null ? "All 3,204 SKUs." : num(n) + " of 3,204 SKUs in view.") +
          " Total daily holding cost " +
          gbp(hold) +
          ", of which " +
          gbp(ex) +
          " is above target.";
      }
      cs.addEventListener("change", render);
      zs.addEventListener("change", render);
      document.querySelector("#sr-reset").addEventListener("click", () => {
        cs.value = "";
        zs.value = "";
        render();
      });
      render();
    })
    .catch(() => {
      document.querySelector("#sr-status").textContent =
        "The dashboard could not load. The report preview below shows the same overview.";
    });
}

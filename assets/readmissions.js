const cap = document.querySelector("#capacity"),
  age = document.querySelector("#age");
if (cap && age) {
  fetch("/assets/capacity-data.json")
    .then((r) => {
      if (!r.ok) throw new Error("Data not available");
      return r.json();
    })
    .then((data) => {
      const pct = (v) => (v * 100).toFixed(1) + "%",
        num = (v) => v.toLocaleString("en-GB");
      function update() {
        const d = data[age.value][cap.value];
        document.querySelector("#capacity-label").textContent = cap.value + "%";
        document.querySelector("#flags").textContent = num(d.flags);
        document.querySelector("#recall").textContent = pct(d.recall);
        document.querySelector("#precision").textContent = pct(d.precision);
        document.querySelector("#capture-fill").style.width = pct(d.recall);
        document
          .querySelector(".capture-bar")
          .setAttribute("aria-label", pct(d.recall) + " of recorded readmissions captured");
        document.querySelector("#explorer-status").textContent =
          `${num(d.captured)} captured · ${num(d.missed)} missed · ${num(d.patients)} test patients. Risk threshold: ${pct(d.threshold)}.`;
      }
      cap.addEventListener("input", update);
      age.addEventListener("change", update);
      document.querySelector("#reset-capacity").addEventListener("click", () => {
        cap.value = "20";
        age.value = "All ages";
        update();
      });
      update();
    })
    .catch(() => {
      cap.disabled = true;
      age.disabled = true;
      document.querySelector("#explorer-status").textContent =
        "The explorer could not load. You can still download the aggregate capacity results below.";
    });
}
const rd = document.querySelector("#rd-n");
if (rd) {
  const F = ["AgeGroup", "Gender", "Race", "Discharge"],
    MIN = 20,
    pct = (v) => (v * 100).toFixed(1) + "%",
    num = (v) => v.toLocaleString("en-GB");
  fetch("/assets/overview-data.json")
    .then((r) => {
      if (!r.ok) throw new Error();
      return r.json();
    })
    .then((d) => {
      const sel = F.map((f) => document.querySelector("#rd-" + f));
      F.forEach((f, i) => d.filters[f].forEach((v, j) => sel[i].add(new Option(v, j))));
      const pick = () => sel.map((s) => (s.value === "" ? null : +s.value)),
        keep = (row, p) => p.every((v, i) => v === null || row[i] === v);
      function agg(key, p) {
        const t = d.tables[key],
          out = t.categories.map((c) => ({ c, n: 0, r: 0, h: 0 }));
        t.rows.forEach((row) => {
          if (keep(row, p)) {
            const o = out[row[4]];
            o.n += row[5];
            o.r += row[6];
            o.h += row[7];
          }
        });
        return out;
      }
      function bars(id, rows) {
        const max = Math.max(...rows.filter((x) => x.n >= MIN).map((x) => x.r / x.n), 0.01);
        document.querySelector(id).innerHTML =
          rows
            .filter((x) => x.n > 0)
            .map((x) => {
              const ok = x.n >= MIN,
                v = ok ? x.r / x.n : 0;
              return (
                '<div class="rd-bar' +
                (ok ? "" : " low") +
                '" title="' +
                num(x.n) +
                ' patients"><span>' +
                x.c +
                '</span><span class="rd-track"><span class="rd-fill" style="width:' +
                ((v / max) * 100).toFixed(1) +
                '%"></span></span><strong>' +
                (ok ? pct(v) : "n<" + MIN) +
                '<span class="sr-only">, ' +
                (ok ? num(x.n) + " patients" : "fewer than " + MIN + " patients, rate hidden") +
                "</span></strong></div>"
              );
            })
            .join("") || '<p class="caption">No patients in this view.</p>';
      }
      function render() {
        const p = pick(),
          dis = agg("discharge", p),
          n = dis.reduce((a, x) => a + x.n, 0),
          r = dis.reduce((a, x) => a + x.r, 0),
          h = dis.reduce((a, x) => a + x.h, 0);
        document.querySelector("#rd-n").textContent = num(n);
        document.querySelector("#rd-rate").textContent = n >= MIN ? pct(r / n) : "—";
        document.querySelector("#rd-a1c").textContent = n >= MIN ? pct(h / n) : "—";
        const st = agg("stay", p);
        let c = 0,
          med = "—";
        if (n >= MIN) {
          for (const x of st) {
            c += x.n;
            if (c >= n / 2) {
              med = x.c + (x.c === "1" ? " day" : " days");
              break;
            }
          }
        }
        document.querySelector("#rd-stay").textContent = med;
        bars("#rd-discharge", dis);
        bars(
          "#rd-prior",
          agg("prior", p).map((x) => ({ ...x, c: x.c === "0" ? "None" : x.c })),
        );
        bars("#rd-age", agg("age", p));
        bars("#rd-los", agg("los", p));
        document.querySelector("#rd-diagnosis").innerHTML =
          agg("diagnosis", p)
            .filter((x) => x.n >= MIN)
            .sort((a, b) => b.r / b.n - a.r / a.n)
            .map(
              (x) =>
                "<tr><td>" +
                x.c +
                "</td><td>" +
                num(x.n) +
                "</td><td>" +
                pct(x.r / x.n) +
                "</td><td>" +
                pct(x.h / x.n) +
                "</td></tr>",
            )
            .join("") || '<tr><td colspan="4">Too few patients in this view.</td></tr>';
        const active = F.filter((f, i) => p[i] !== null).length;
        document.querySelector("#rd-status").textContent = active
          ? num(n) + " of 69,987 patients match " + active + " filter" + (active > 1 ? "s" : "") + "."
          : "All 69,987 patients. Use the filters to compare groups.";
      }
      sel.forEach((s) => s.addEventListener("change", render));
      document.querySelector("#rd-reset").addEventListener("click", () => {
        sel.forEach((s) => (s.value = ""));
        render();
      });
      render();
    })
    .catch(() => {
      document.querySelector("#rd-status").textContent =
        "The dashboard could not load. The Power BI screenshot below shows the same overview.";
    });
}

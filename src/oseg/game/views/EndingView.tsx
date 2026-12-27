import { useMemo, useEffect, useState, useRef } from "react";
import { Engine } from "../../engine/Engine";
import { ThemeModel } from "../../engine/models/ThemeModel";
import { convertHistoricalResultsToFinalResults } from "../../utils/FinalResultsAdapter";
import EndingSlides from "../components/EndingSlides";
import FinalResults from "../components/FinalResults";
import ResultsByState from "../components/ResultsByState";
import "./EndingView.css";
import MapView from "./MapView";
import FurtherReading from "../components/FurtherReading";
import * as d3 from "d3";

interface EndingViewProps {
  engine: Engine;
  theme: ThemeModel;
  mapSvg: string;
}

enum EndingTab {
  EndingSlides,
  ResultsByState,
  OverallResultsDetailed,
  Map,
  FurtherReading,
  DetailedMap,
}

// ============================================================
// HELPER: normalize Turkish characters AND collapse multiple spaces
// ============================================================
function normalizeName(name: string): string {
  return name
    .toLocaleLowerCase("tr")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/i̇/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")
    .replace(/\s+/g, " ")
    .trim();
}

// ============================================================
// CONFIGURATIONS FOR EACH MAP TYPE
// ============================================================

// --- Turkey config ---
function getTurkeyConfig() {
  const cityNameMap: Record<string, string> = {
    "01": "ADANA", "02": "ADIYAMAN", "03": "AFYONKARAHİSAR", "04": "AĞRI",
    "05": "AMASYA", "06": "ANKARA", "07": "ANTALYA", "08": "ARTVİN",
    "09": "AYDIN", "10": "BALIKESİR", "11": "BİLECİK", "12": "BİNGÖL",
    "13": "BİTLİS", "14": "BOLU", "15": "BURDUR", "16": "BURSA",
    "17": "ÇANAKKALE", "18": "ÇANKIRI", "19": "ÇORUM", "20": "DENİZLİ",
    "21": "DİYARBAKIR", "22": "EDİRNE", "23": "ELAZIĞ", "24": "ERZİNCAN",
    "25": "ERZURUM", "26": "ESKİŞEHİR", "27": "GAZİANTEP", "28": "GİRESUN",
    "29": "GÜMÜŞHANE", "30": "HAKKARİ", "31": "HATAY", "32": "ISPARTA",
    "33": "MERSİN", "34": "İSTANBUL", "35": "İZMİR", "36": "KARS",
    "37": "KASTAMONU", "38": "KAYSERİ", "39": "KIRKLARELİ", "40": "KIRŞEHİR",
    "41": "KOCAELİ", "42": "KONYA", "43": "KÜTAHYA", "44": "MALATYA",
    "45": "MANİSA", "46": "KAHRAMANMARAŞ", "47": "MARDİN", "48": "MUĞLA",
    "49": "MUŞ", "50": "NEVŞEHİR", "51": "NİĞDE", "52": "ORDU",
    "53": "RİZE", "54": "SAKARYA", "55": "SAMSUN", "56": "SİİRT",
    "57": "SİNOP", "58": "SİVAS", "59": "TEKİRDAĞ", "60": "TOKAT",
    "61": "TRABZON", "62": "TUNCELİ", "63": "ŞANLIURFA", "64": "UŞAK",
    "65": "VAN", "66": "YOZGAT", "67": "ZONGULDAK", "68": "AKSARAY",
    "69": "BAYBURT", "70": "KARAMAN", "71": "KIRIKKALE", "72": "BATMAN",
    "73": "ŞIRNAK", "74": "BARTIN", "75": "ARDAHAN", "76": "IĞDIR",
    "77": "YALOVA", "78": "KARABÜK", "79": "KİLİS", "80": "OSMANİYE",
    "81": "DÜZCE",
  };

  const cityNameToPlate: Record<string, string> = {};
  Object.entries(cityNameMap).forEach(([plate, name]) => {
    cityNameToPlate[normalizeName(name)] = plate;
  });

  const candidates = ["rte", "kk", "so", "mi", "my", "sd", "fe"];
  const nameMapping: Record<string, string> = {
    rte: "Recep Tayyip Erdoğan",
    kk: "Kemal Kılıçdaroğlu",
    so: "Sinan Oğan",
    mi: "Muharrem İnce",
    my: "Mansur Yavaş",
    sd: "Selahattin Demirtaş",
    fe: "Fatih Erbakan",
  };
  const scales = {
    rte: d3.scaleLinear<string, string>().domain([40, 80]).range(["#fef08a", "#a16207"]),
    kk: d3.scaleLinear<string, string>().domain([40, 80]).range(["#fca5a5", "#991b1b"]),
    so: d3.scaleLinear<string, string>().domain([40, 80]).range(["#93c5fd", "#1d4ed8"]),
    mi: d3.scaleLinear<string, string>().domain([40, 80]).range(["#86efac", "#15803d"]),
    my: d3.scaleLinear<string, string>().domain([40, 80]).range(["#fca5a5", "#991b1b"]),
    sd: d3.scaleLinear<string, string>().domain([40, 80]).range(["#c084fc", "#7c3aed"]),
    fe: d3.scaleLinear<string, string>().domain([40, 80]).range(["#fdba74", "#c2410c"]),
  };
  const labels: Record<string, string> = {
    rte: "RTE",
    kk: "KK",
    so: "S. Oğan",
    mi: "M. İnce",
    my: "M. Yavaş",
    sd: "S. Demirtaş",
    fe: "F. Erbakan",
  };
  const colors: Record<string, string> = {
    rte: "#eab308",
    kk: "#ef4444",
    so: "#3b82f6",
    mi: "#22c55e",
    my: "#ef4444",
    sd: "#8b5cf6",
    fe: "#ea580c",
  };

  return {
    cityNameMap,
    cityNameToPlate,
    candidates,
    nameMapping,
    scales,
    labels,
    colors,
    dataUrl: "/fuck/data/election2023.json",
    svgUrl: "/fuck/turkey-map.svg",
    hasCityMode: true,
  };
}

// --- US config ---
function getUSConfig() {
  // For US, we don't need province mapping
  const cityNameMap: Record<string, string> = {};
  const cityNameToPlate: Record<string, string> = {};

  const candidates = ["sanders", "lbj", "bryant", "morse"];
  const nameMapping: Record<string, string> = {
    sanders: "Bernie Sanders",
    lbj: "Lyndon B. Johnson",
    bryant: "Farris Bryant",
    morse: "Wayne Morse",
  };
  const scales = {
    sanders: d3.scaleLinear<string, string>().domain([40, 80]).range(["#ff0000", "#990000"]),
    lbj: d3.scaleLinear<string, string>().domain([40, 80]).range(["#3b82f6", "#1e3a8a"]),
    bryant: d3.scaleLinear<string, string>().domain([40, 80]).range(["#facc15", "#b45309"]),
    morse: d3.scaleLinear<string, string>().domain([40, 80]).range(["#22c55e", "#15803d"]),
  };
  const labels: Record<string, string> = {
    sanders: "Sanders",
    lbj: "LBJ",
    bryant: "Bryant",
    morse: "Morse",
  };
  const colors: Record<string, string> = {
    sanders: "#ff0000",
    lbj: "#3b82f6",
    bryant: "#facc15",
    morse: "#22c55e",
  };

  return {
    cityNameMap,
    cityNameToPlate,
    candidates,
    nameMapping,
    scales,
    labels,
    colors,
    dataUrl: "/fuck/data/us1968.json",
    svgUrl: "/fuck/us-map.svg",
    hasCityMode: false,
  };
}

// ============================================================
// COMPUTE CITY DATA (province aggregation) – Turkey only
// ============================================================
function computeCityData(districtData: any, candidates: string[]) {
  const cityTotals: Record<string, any> = {};

  for (const [key, district] of Object.entries(districtData)) {
    const plate = key.split('-')[0];
    if (!cityTotals[plate]) {
      cityTotals[plate] = {};
      candidates.forEach(c => cityTotals[plate][c] = { votes: 0, pct: 0 });
    }
    const d = district as any;
    candidates.forEach(c => {
      const v = parseInt(d[c].votes.replace(/\./g, '')) || 0;
      cityTotals[plate][c].votes += v;
    });
  }

  for (const totals of Object.values(cityTotals)) {
    const total = candidates.reduce((sum, c) => sum + totals[c].votes, 0);
    if (total > 0) {
      candidates.forEach(c => {
        totals[c].pct = ((totals[c].votes / total) * 100).toFixed(2);
        totals[c].votes = totals[c].votes.toLocaleString('tr-TR');
      });
      let winner = candidates[0];
      let maxPct = parseFloat(totals[winner].pct);
      candidates.forEach(c => {
        if (parseFloat(totals[c].pct) > maxPct) {
          winner = c;
          maxPct = parseFloat(totals[c].pct);
        }
      });
      totals.winner = winner;
    }
  }

  return cityTotals;
}

// ============================================================
// SCALING FUNCTION (generic)
// ============================================================
function applyProvinceResults(
  electionData: any,
  gameResults: Record<string, Record<string, number>>,
  candidates: string[],
  nameMapping: Record<string, string>,
  cityNameToPlate: Record<string, string>
) {
  const adjustedData = JSON.parse(JSON.stringify(electionData));

  Object.entries(gameResults).forEach(([provinceName, gameVotes]) => {
    const normalizedProvince = normalizeName(provinceName);
    let plate = cityNameToPlate[normalizedProvince];
    if (!plate) {
      // Fallback 1: extract a 1-2 digit plate number if present (e.g. "72 Batman")
      const numMatch = provinceName.match(/\b(\d{1,2})\b/);
      if (numMatch) {
        const candidatePlate = numMatch[1].padStart(2, "0");
        if (Object.values(cityNameToPlate).includes(candidatePlate)) {
          plate = candidatePlate;
        }
      }
    }
    if (!plate) {
      // Fallback 2: substring match, longest key first (handles "Batman Province",
      // "Afyon" vs "Afyonkarahisar", zero-width chars, etc.)
      const keys = Object.keys(cityNameToPlate).sort((a, b) => b.length - a.length);
      for (const key of keys) {
        if (key.length >= 4 && (normalizedProvince.includes(key) || key.includes(normalizedProvince))) {
          plate = cityNameToPlate[key];
          break;
        }
      }
    }
    if (!plate) {
      console.warn(`Unknown province: ${provinceName} (normalized: ${normalizedProvince})`);
      return;
    }

    const normalizedGameVotes: Record<string, number> = {};
    for (const [gameName, votes] of Object.entries(gameVotes)) {
      normalizedGameVotes[normalizeName(gameName)] = votes;
    }

    const baseTotals: Record<string, number> = {};
    candidates.forEach((c) => { baseTotals[c] = 0; });
    Object.entries(electionData).forEach(([key, d]: [string, any]) => {
      if (key.startsWith(plate + "-")) {
        candidates.forEach((c) => {
          baseTotals[c] += parseInt(d[c].votes.replace(/\./g, "")) || 0;
        });
      }
    });

    const factors: Record<string, number> = {};
    candidates.forEach((c) => {
      const expectedName = nameMapping[c];
      const normalizedExpected = normalizeName(expectedName);
      const gameVote = normalizedGameVotes[normalizedExpected] ?? 0;
      const baseVote = baseTotals[c];
      factors[c] = baseVote > 0 ? gameVote / baseVote : 0;
    });

    Object.keys(adjustedData).forEach((key) => {
      if (!key.startsWith(plate + "-")) return;
      const d = adjustedData[key];
      candidates.forEach((c) => {
        const baseVotes = parseInt(d[c].votes.replace(/\./g, "")) || 0;
        const scaled = Math.round(baseVotes * factors[c]);
        d[c].votes = scaled.toLocaleString("tr-TR");
      });

      const total = candidates.reduce(
        (sum, c) => sum + parseInt(d[c].votes.replace(/\./g, "")) || 0,
        0
      );
      if (total > 0) {
        candidates.forEach((c) => {
          const v = parseInt(d[c].votes.replace(/\./g, "")) || 0;
          d[c].pct = ((v / total) * 100).toFixed(2);
        });
        let winner = candidates[0];
        let maxPct = parseFloat(d[winner].pct);
        candidates.forEach((c) => {
          if (parseFloat(d[c].pct) > maxPct) {
            winner = c;
            maxPct = parseFloat(d[c].pct);
          }
        });
        d.winner = winner;
      }
    });
  });

  return adjustedData;
}

// ============================================================
// D3 RENDER FUNCTION (generic)
// ============================================================
// "ESKİŞEHİR" -> "Eskişehir" (Turkish I/İ rules); mixed-case names are left alone
function titleTr(name: string) {
  return name.replace(/\p{Lu}{2,}/gu, (w) => w[0] + w.slice(1).toLocaleLowerCase("tr-TR"));
}

// Adds the real 2023 percentage next to each game result
function addReal(game: any, real: any) {
  Object.entries(game || {}).forEach(([key, row]: [string, any]) => {
    Object.keys(row).forEach((c) => {
      if (c !== "winner" && real?.[key]?.[c]) row[c].real = parseFloat(real[key][c].pct);
    });
  });
}

// Erdogan's lead over the main opposition, game minus real 2023, in points
function lead(d: any, field: "pct" | "real") {
  const v = (c: string) => parseFloat(d?.[c]?.[field] ?? 0) || 0;
  return v("rte") - Math.max(v("kk"), v("my"));
}

const PARTY_COLORS: Record<string, string> = { rte: "#f5b82e", kk: "#f26b6b", my: "#f26b6b", so: "#6ea8fe", mi: "#5fd38d", sd: "#8b5cf6", fe: "#ea580c" };

// Arrows (shift vs real 2023, per province) and winning-margin circles
function drawOverlay(g: any, data: any, mode: string, names: Record<string, string>, onHover: any) {
  const num = (v: any) => parseInt(String(v).replace(/\./g, "")) || 0;
  const groups: Record<string, any[]> = {};
  const titles: Record<string, string> = {};
  g.selectAll("#features > g").each(function (this: any) {
    const id = normalizeName(this.getAttribute("id") || "");
    const key = mode === "swing" ? id.split("-")[0] : id;
    (groups[key] ||= []).push(this);
    titles[key] = mode === "swing" ? names[key] || key : this.getAttribute("title") || id.replace(/^[0-9]+-/, "");
  });
  g.selectAll("#features path").style("fill", "#ffffff")
    .style("stroke", mode === "swing" ? "#ffffff" : "#e2e8f0").style("stroke-width", mode === "swing" ? "1.5px" : "0.7px");
  g.selectAll("#iller path").style("fill", "none").style("stroke", "#64748b").style("stroke-width", "2px")
    .style("pointer-events", "none");

  const rows = Object.keys(groups).filter((k) => data[k]?.winner).map((k) => {
    const boxes = groups[k].map((e) => e.getBBox());
    const left = Math.min(...boxes.map((b) => b.x)), right = Math.max(...boxes.map((b) => b.x + b.width));
    const top = Math.min(...boxes.map((b) => b.y)), bottom = Math.max(...boxes.map((b) => b.y + b.height));
    const d = data[k];
    const votes = Object.keys(d).filter((c) => c !== "winner").map((c) => num(d[c].votes)).sort((a, b) => b - a);
    return { d, x: (left + right) / 2, y: (top + bottom) / 2, title: titles[k], margin: votes[0] - (votes[1] || 0) };
  });
  const maxMargin = Math.max(1, ...rows.map((r) => r.margin));

  rows.forEach((r) => {
    const mark = g.append("g")
      .style("cursor", "pointer")
      .on("click", () => onHover(r.title, r.d, true))
      .on("mouseover", () => onHover(r.title, r.d))
      .on("mouseout", () => onHover("", null));
    if (mode === "gap") {
      mark.append("circle")
        .attr("cx", r.x).attr("cy", r.y)
        .attr("r", 2 + 23 * Math.sqrt(r.margin / maxMargin))
        .style("fill", PARTY_COLORS[r.d.winner] || "#94a3b8").style("fill-opacity", 0.8)
        .style("stroke", "white");
      return;
    }
    const shift = lead(r.d, "pct") - lead(r.d, "real");
    const len = 12 + Math.min(Math.abs(shift), 30);
    const color = shift >= 0 ? "#e08a00" : "#dc2626";
    const angle = shift >= 0 ? -35 : -145;
    mark.append("path")
      .attr("d", `M ${-len / 2} -2 H ${len / 2 - 8} V -7 L ${len / 2 + 2} 0 L ${len / 2 - 8} 7 V 2 H ${-len / 2} Z`)
      .attr("transform", `translate(${r.x},${r.y + 4}) rotate(${angle})`)
      .style("fill", color);
    mark.append("text")
      .attr("x", r.x).attr("y", r.y - 14).attr("text-anchor", "middle")
      .style("font-size", "13px").style("font-weight", "700").style("fill", color)
      .text(`${shift >= 0 ? "+" : ""}${shift.toFixed(1)}`);
  });
}

let svgCache: Record<string, Promise<string>> = {};
function loadSvg(url: string) {
  // download once; dropping non-scaling strokes makes zoom and pan much lighter
  svgCache[url] ||= fetch(url).then((r) => r.text()).then((t) => t.replace(/vector-effect:\s*non-scaling-stroke;/g, "").replace(/g#features > g:hover\s*\{[^}]*\}/g, ""));
  return svgCache[url].then((t) => new DOMParser().parseFromString(t, "image/svg+xml"));
}

function renderMap(
  container: HTMLDivElement,
  data: any,
  onHover: (name: string, districtData: any, pick?: boolean) => void,
  mode: "district" | "city" | "swing" | "gap",
  svgUrl: string,
  scales: any,
  cityNameMap: Record<string, string>
) {
  d3.select(container).selectAll("*").remove();

  const width = container.clientWidth;
  const height = container.clientHeight;

  const svg = d3
    .select(container)
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const g = svg.append("g");

  svg.style("display", "block");
  let frame = 0;
  const zoom = d3
    .zoom()
    .scaleExtent([0.3, 20])
    .clickDistance(5)
    .on("zoom", (event) => {
      const t = event.transform.toString();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => g.attr("transform", t));
    });

  d3.select(container).style("overflow", "hidden").call(zoom as any);

  loadSvg(svgUrl)
    .then((response) => {
      const importedSvg = response.documentElement;
      while (importedSvg.children.length > 0) {
        g.node()!.appendChild(importedSvg.children[0]);
      }

      d3.selectAll("#features > g").each(function () {
        const group = d3.select(this);
        const idKey = normalizeName(group.attr("id") || "");
        let districtData;
        let name;

        if (mode === "district" || mode === "gap") {
          districtData = data[idKey];
          name = group.attr("title") || idKey.replace(/^[0-9]+-/, "").replace(/-/g, " ");
        } else {
          const plate = idKey.split('-')[0];
          districtData = data[plate];
          name = cityNameMap[plate] || plate;
        }

        if (districtData && districtData.winner) {
          const color = scales[districtData.winner as keyof typeof scales](
            districtData[districtData.winner].pct
          );
          group
            .selectAll("path")
            .style("fill", color)
            .style("stroke", "#ffffff")
            .style("stroke-width", "0.5px");
        } else {
          group.selectAll("path").style("fill", "#cbd5e1");
        }

        group
          .on("click", () => districtData && onHover(name, districtData, true))
          .on("mouseover", function () {
            if (districtData) {
              onHover(name, districtData);
            } else {
              onHover(name, null);
            }
          })
          .on("mouseout", function () {
            onHover("", null);
          });
      });

      if (mode === "swing" || mode === "gap") drawOverlay(g, data, mode, cityNameMap, onHover);
      const bbox = g.node()!.getBBox();
      if (bbox.width > 0 && bbox.height > 0) {
        const scale = Math.min(width / bbox.width, height / bbox.height) * 0.92;
        const centerX = width / 2 - (bbox.x + bbox.width / 2) * scale;
        const centerY = height / 2 - (bbox.y + bbox.height / 2) * scale;
        const initialTransform = d3.zoomIdentity
          .translate(centerX, centerY)
          .scale(scale);
        g.attr("transform", initialTransform.toString());
        d3.select(container).call(zoom.transform as any, initialTransform);
      }
    })
    .catch((err) => {
      console.error("Error loading SVG:", err);
    });
}

// ============================================================
// DETAILED MAP VIEW COMPONENT
// ============================================================
function DetailedMapView({
  engine,
  theme,
  mapType = "turkey",
}: {
  engine: Engine;
  theme: ThemeModel;
  mapType?: "turkey" | "us";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adjustedData, setAdjustedData] = useState<any>(null);
  const [cityData, setCityData] = useState<any>(null);
  const [mode, setMode] = useState<"district" | "city" | "swing" | "gap">("district");
  const [pinned, setPinned] = useState<{ name: string; data: any } | null>(null);
  const [hoveredDistrict, setHoveredDistrict] = useState<{
    name: string;
    data: any;
  } | null>(null);

  // Load the correct config for this map type
  const config = useMemo(() => (mapType === "turkey" ? getTurkeyConfig() : getUSConfig()), [mapType]);
  const {
    cityNameMap,
    cityNameToPlate,
    candidates,
    nameMapping,
    scales,
    labels,
    colors,
    dataUrl,
    svgUrl,
    hasCityMode,
  } = config;

  useEffect(() => {
    async function loadAndRender() {
      try {
        const response = await fetch(dataUrl);
        if (!response.ok) throw new Error("Failed to load district data");
        const electionData = await response.json();

        const gameResults: Record<string, Record<string, number>> = {};
        const stateControllers = engine.scenarioController.stateControllers;
        const gameCandidates = engine.scenarioController.getCandidates();

        stateControllers.forEach((state) => {
          const stateName = state.model.name;
          const votes: Record<string, number> = {};
          gameCandidates.forEach((candidate) => {
            const fullName =
              candidate.model.firstName + " " + candidate.model.lastName;
            votes[fullName] = state.getPvsForCandidate(candidate);
          });
          gameResults[stateName] = votes;
        });

        // Apply scaling using the correct config
        const adjusted = applyProvinceResults(
          electionData,
          gameResults,
          candidates,
          nameMapping,
          cityNameToPlate
        );

        // Compute city aggregation only for Turkey
        let cityAgg = null;
        if (mapType === "turkey") {
          cityAgg = computeCityData(adjusted, candidates);
        }
        setAdjustedData(adjusted);
        addReal(adjusted, electionData);
        if (cityAgg) addReal(cityAgg, computeCityData(electionData, ['rte', 'kk', 'so', 'mi']));
        setCityData(cityAgg);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError("Failed to load map data.");
        setLoading(false);
      }
    }

    loadAndRender();
  }, [engine, dataUrl, cityNameToPlate, candidates, nameMapping, mapType]);

  // Render the map when data or mode changes
  useEffect(() => {
    if (!loading && !error && adjustedData && containerRef.current) {
      requestAnimationFrame(() => {
        if (containerRef.current) {
          const dataToRender = mode === "district" || mode === "gap" ? adjustedData : cityData;
          if (dataToRender) {
            renderMap(
              containerRef.current,
              dataToRender,
              (name, data, pick) => {
                if (pick) setPinned((old) => (old && old.data === data ? null : { name, data }));
                else setHoveredDistrict(data ? { name, data } : null);
              },
              mode,
              svgUrl,
              scales,
              cityNameMap
            );
          }
        }
      });
    }
  }, [loading, error, adjustedData, cityData, mode, svgUrl, scales, cityNameMap]);

  return (
    <div style={{ display: "flex", height: "80vh", gap: "0", background: "#e9ecf2" }}>
      <div style={{ flex: "1 1 0", minWidth: 0, overflow: "hidden", position: "relative" }}>
        {mode === "swing" && (
          <div style={{ position: "absolute", top: 8, left: 8, right: 8, zIndex: 1, background: "white", color: "#0f172a", padding: "6px 10px", borderRadius: 6, pointerEvents: "none" }}>
            Change in Erdoğan's lead compared with real 2023, in points. <b style={{ color: "#b45309" }}>↗ better for Erdoğan</b>, <b style={{ color: "#dc2626" }}>↖ worse</b>.
          </div>
        )}
        {loading && (
          <div style={{ color: theme.primaryGameWindowTextColor, padding: "20px" }}>
            Loading detailed map...
          </div>
        )}
        {error && <div style={{ color: "red", padding: "20px" }}>{error}</div>}
        <div
          ref={containerRef}
          style={{
            width: "100%",
            height: "100%",
            background: "#e9ecf2",
            position: "relative",
            display: loading || error ? "none" : "block",
          }}
        />
      </div>

      <div
        style={{
          flex: "0 0 260px",
          minWidth: 0,
          background: "white",
          borderLeft: "2px solid #d1d9e6",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
        }}
      >
        <h2
          style={{
            fontSize: "1.2rem",
            fontWeight: 600,
            color: "#1e293b",
            borderBottom: "2px solid #3b82f6",
            paddingBottom: "8px",
            marginBottom: "15px",
          }}
        >
          📍 {mode === "district" ? "District" : "State"} Info
        </h2>

        {hasCityMode && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              background: "#e2e8f0",
              borderRadius: "8px",
              padding: "4px",
              marginBottom: "15px",
            }}
          >
            <button
              style={{
                flex: 1,
                padding: "8px 10px",
                border: "none",
                borderRadius: "6px",
                background: mode === "district" ? "white" : "transparent",
                fontWeight: 600,
                cursor: "pointer",
                color: mode === "district" ? "#0f172a" : "#64748b",
                boxShadow: mode === "district" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
              }}
              onClick={() => { setPinned(null); setMode("district"); }}
            >
              District Mode
            </button>
            <button
              style={{
                flex: 1,
                padding: "8px 10px",
                border: "none",
                borderRadius: "6px",
                background: mode === "city" ? "white" : "transparent",
                fontWeight: 600,
                cursor: "pointer",
                color: mode === "city" ? "#0f172a" : "#64748b",
                boxShadow: mode === "city" ? "0 1px 3px rgba(0,0,0,0.12)" : "none",
              }}
              onClick={() => { setPinned(null); setMode("city"); }}
            >
              State Mode
            </button>
              <button style={{ flex: 1, border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 600, background: mode === "swing" ? "white" : "transparent", color: "#0f172a" }} onClick={() => { setPinned(null); setMode("swing"); }}>Arrows vs 2023</button>
              <button style={{ flex: 1, border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 600, background: mode === "gap" ? "white" : "transparent", color: "#0f172a" }} onClick={() => { setPinned(null); setMode("gap"); }}>Vote Gap</button>
          </div>
        )}

        {(pinned ?? hoveredDistrict) ? (
          <>
            <div
              style={{
                fontSize: "2rem",
                fontWeight: 700,
                color: "#0f172a",
                wordBreak: "break-word",
                textTransform: "capitalize",
              }}
            >
              {titleTr((pinned ?? hoveredDistrict)!.name)}
              {pinned && (
                <button onClick={() => setPinned(null)} style={{ display: "block", fontSize: "0.9rem", cursor: "pointer" }}>🔒 Locked · click to unlock</button>
              )}
              {mode === "swing" && (
                <div style={{ fontSize: "1rem", textTransform: "none" }}>
                  Erdoğan's lead vs 2023: {(lead((pinned ?? hoveredDistrict)!.data, "pct") - lead((pinned ?? hoveredDistrict)!.data, "real")).toFixed(1)} points
                </div>
              )}
            </div>
            <div
              style={{
                marginTop: "15px",
                fontSize: "1rem",
                color: "#334155",
                lineHeight: "1.8",
              }}
            >
              {[...candidates]
                .sort((x, y) => {
                  const votes = (c: string) => parseInt(String((pinned ?? hoveredDistrict)!.data[c]?.votes ?? 0).replace(/\./g, "")) || 0;
                  return votes(y) - votes(x);
                })
                .map((key) => {
                const data = (pinned ?? hoveredDistrict)!.data[key];
                if (!data) return null;
                const isWinner = (pinned ?? hoveredDistrict)!.data.winner === key;
                return (
                  <div
                    key={key}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "6px 10px",
                      marginBottom: "6px",
                      borderRadius: "6px",
                      background: "#f8fafc",
                      fontWeight: isWinner ? "bold" : "normal",
                      border: isWinner ? "1px solid #cbd5e1" : "none",
                    }}
                  >
                    <span>
                      <span
                        style={{
                          display: "inline-block",
                          width: "10px",
                          height: "10px",
                          borderRadius: "50%",
                          background: colors[key],
                          marginRight: "6px",
                        }}
                      />
                      <strong>{labels[key]}</strong>
                    </span>
                    <span>
                      %{data.pct} ({data.votes} Votes)
                      {data.real !== undefined && (
                        <small style={{ display: "block", textAlign: "right", color: "#64748b" }}>
                          2023: %{data.real.toFixed(2)} ({parseFloat(data.pct) >= data.real ? "+" : ""}{(parseFloat(data.pct) - data.real).toFixed(2)})
                        </small>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div style={{ color: "#94a3b8", fontSize: "1.2rem", marginTop: "20px" }}>
            {mode === "district" ? "Hover over a district" : "Hover over a state"}
          </div>
        )}

        <div
          style={{
            marginTop: "auto",
            paddingTop: "20px",
            borderTop: "1px solid #e2e8f0",
            color: "#64748b",
            fontSize: "0.85rem",
          }}
        >
          {mode === "swing" && <p>↗ Erdoğan did better than in 2023 · ↖ worse. Longer means a bigger shift.</p>}
          <p>🖱️ Scroll to zoom · Drag to pan</p>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ENDING VIEW
// ============================================================

function EndingView(props: EndingViewProps) {
  const [currentTab, setCurrentTab] = useState<EndingTab>(EndingTab.EndingSlides);
  const { engine, theme, mapSvg } = props;

  const [finalResults, setFinalResults] = useState(() => engine.getFinalResults());
  const [historicalResults, setHistoricalResults] = useState(() =>
    engine.getHistoricalResults()
  );

  useEffect(() => {
    const newFinalResults = engine.getFinalResults();
    setFinalResults(newFinalResults);
    setHistoricalResults(engine.getHistoricalResults());
  }, [engine, engine.scenarioController.model]);

  if (engine == null) {
    return <div>ERROR ENGINE NULL</div>;
  }

  function getTab() {
    if (currentTab == EndingTab.EndingSlides) {
      return (
        <>
          <EndingSlides theme={theme} ending={engine.getEnding()} />
          <FinalResults engine={engine} theme={theme} results={finalResults} />
        </>
      );
    } else if (currentTab == EndingTab.Map) {
      return (
        <MapView
          fullyColored={true}
          theme={theme}
          onStateClicked={null}
          engine={engine}
          mapSvg={mapSvg}
        />
      );
    } else if (currentTab == EndingTab.OverallResultsDetailed) {
      return (
        <div style={{ color: theme.primaryGameWindowTextColor }}>
          <h2>Results - This Game</h2>
          <FinalResults engine={engine} theme={theme} results={finalResults} />
          {historicalResults && (
            <>
              <h2>Results - Historical</h2>
              <FinalResults
                engine={engine}
                theme={theme}
                results={convertHistoricalResultsToFinalResults(
                  historicalResults,
                  engine.scenarioController.getCandidates()
                )}
              />
            </>
          )}
        </div>
      );
    } else if (currentTab == EndingTab.ResultsByState) {
      return <ResultsByState engine={engine} theme={theme} />;
    } else if (currentTab == EndingTab.FurtherReading) {
      return <FurtherReading engine={engine} theme={theme} />;
    } else if (currentTab == EndingTab.DetailedMap) {
      const scenarioName = engine.scenarioController?.model?.scenarioName || "";
      let mapType: "turkey" | "us" = "turkey";
      if (scenarioName === "1964: Kentucky Fried Politics") {
        mapType = "us";
      }
      return <DetailedMapView engine={engine} theme={theme} mapType={mapType} />;
    }
  }

  const scenarioName = engine.scenarioController?.model?.scenarioName || "";

  // Show the Detailed Map button for scenarios that have a map
  const showDetailedMap =
    scenarioName === "2023: The Election of the Century" ||
    scenarioName === "1964: Kentucky Fried Politics";

  return (
    <div className="EndingView">
      {getTab()}
      <div>
        <button
          disabled={currentTab == EndingTab.EndingSlides}
          onClick={() => setCurrentTab(EndingTab.EndingSlides)}
        >
          {engine.getLocalization("Slides")}
        </button>
        <button
          disabled={currentTab == EndingTab.Map}
          onClick={() => setCurrentTab(EndingTab.Map)}
        >
          {engine.getLocalization("Map")}
        </button>
        <button
          disabled={currentTab == EndingTab.ResultsByState}
          onClick={() => setCurrentTab(EndingTab.ResultsByState)}
        >
          {engine.getLocalization("Results By State")}
        </button>
        <button
          disabled={currentTab == EndingTab.FurtherReading}
          onClick={() => setCurrentTab(EndingTab.FurtherReading)}
        >
          {engine.getLocalization("Further Reading")}
        </button>
        <button
          disabled={currentTab == EndingTab.OverallResultsDetailed}
          onClick={() => setCurrentTab(EndingTab.OverallResultsDetailed)}
        >
          {engine.getLocalization("Overall Results Detailed")}
        </button>
        {showDetailedMap && (
          <button
            disabled={currentTab == EndingTab.DetailedMap}
            onClick={() => setCurrentTab(EndingTab.DetailedMap)}
          >
            Detailed Map
          </button>
        )}
      </div>
    </div>
  );
}

export default EndingView;
(function () {
  "use strict";

  const DEFAULT_TEXT = "Última atualização: não disponível";
  const SOURCE_CANDIDATE_FIELDS = [
    "activated_at",
    "promoted_at",
    "release_activated_at",
    "published_at",
    "generated_at",
    "updated_at"
  ];
  const FALLBACK_CREATED_AT = ["created_at", "createdOn", "created"];
  const SOURCE_TIMEZONE = "America/Sao_Paulo";

  function toDateParts(raw) {
    if (!raw || typeof raw !== "string") return null;
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    return {
      day: match[3],
      month: match[2],
      year: match[1]
    };
  }

  function formatDateRaw(rawValue, withTime) {
    const dateParts = toDateParts(String(rawValue || ""));
    if (!dateParts) return null;
    if (!withTime) return `${dateParts.day}/${dateParts.month}/${dateParts.year}`;

    const date = new Date(String(rawValue));
    if (Number.isNaN(date.getTime())) return null;

    return new Intl.DateTimeFormat("pt-BR", {
      timeZone: SOURCE_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function findValue(container, keys) {
    if (!container || typeof container !== "object") return null;
    for (const key of keys) {
      if (container[key]) return container[key];
    }
    return null;
  }

  function getTimestampFromPayload(payload) {
    return (
      findValue(payload, SOURCE_CANDIDATE_FIELDS)
      || findValue(payload, FALLBACK_CREATED_AT)
      || null
    );
  }

  async function loadManifest(metadata) {
    const manifestPath = metadata?.manifest;
    if (!manifestPath || typeof manifestPath !== "string") return null;

    try {
      const response = await fetch(manifestPath, { cache: "no-store" });
      if (!response.ok) return null;
      const manifest = await response.json();
      return getTimestampFromPayload(manifest);
    } catch (error) {
      return null;
    }
  }

  function pickActivePointer(pointer) {
    if (pointer && typeof pointer === "object" && pointer.release_id) return pointer;
    return null;
  }

  async function loadActivePointer() {
    if (window.SeloReleaseData?.current) {
      const current = await window.SeloReleaseData.current().catch(() => null);
      const pointer = pickActivePointer(current);
      if (pointer) return pointer;
    }

    try {
      const response = await fetch("data/current.json", { cache: "no-store" });
      if (!response.ok) return null;
      const pointer = await response.json();
      return pickActivePointer(pointer);
    } catch (error) {
      return null;
    }
  }

  async function loadLastUpdateMetadata() {
    const placeholders = document.querySelectorAll("[data-last-update]");
    if (!placeholders.length) return { loaded: false, reason: "no_placeholders" };

    try {
      const pointer = await loadActivePointer();
      if (!pointer) {
        placeholders.forEach((node) => {
          node.textContent = DEFAULT_TEXT;
        });
        console.error("[last-update] Não foi possível carregar metadados da release ativa.");
        return { loaded: false, reason: "no_pointer" };
      }

      const timestamp = getTimestampFromPayload(pointer) || await loadManifest(pointer);
      const dateText = formatDateRaw(timestamp, false);
      const fallbackText = timestamp ? `Última atualização: ${dateText || "não disponível"}` : DEFAULT_TEXT;

      placeholders.forEach((node) => {
        const withTime = String(node.dataset.lastUpdateWithTime || "").toLowerCase() === "true";
        const valueOnly = String(node.dataset.lastUpdateValueOnly || "").toLowerCase() === "true";
        const text = formatDateRaw(timestamp, withTime) || "não disponível";
        node.textContent = valueOnly
          ? (withTime ? text : (dateText || "não disponível"))
          : (withTime ? `Última atualização: ${text}` : `Última atualização: ${dateText || "não disponível"}`);
      });

      if (!dateText) {
        console.error("[last-update] Timestamp encontrado sem formato válido:", timestamp);
      }

      return { loaded: Boolean(timestamp), release_id: pointer.release_id, timestamp };
    } catch (error) {
      placeholders.forEach((node) => {
        node.textContent = DEFAULT_TEXT;
      });
      console.warn("[last-update] Erro ao preencher data integrada.", error);
      return { loaded: false, reason: "exception", error };
    }
  }

  window.loadLastUpdateMetadata = loadLastUpdateMetadata;
  document.addEventListener("DOMContentLoaded", () => {
    loadLastUpdateMetadata();
  });
})();

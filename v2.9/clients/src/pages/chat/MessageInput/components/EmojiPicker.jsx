import React from "react";
import { Input, Spin } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import useGifs from "../hooks/useGifs";

export default function GifPicker({ onSelect, onClose }) {
  const {
    query = "",
    setQuery = () => {},
    localGifs = [],
    onlineGifs = [],
    loadingLocal = false,
    loadingOnline = false,
    loadingMore = false,
    hasMore = false,
    onlineExhausted = true,
    loadMore = () => {},
  } = useGifs() || {};

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (
      scrollHeight - scrollTop - clientHeight < 60 &&
      hasMore &&
      !loadingMore
    ) {
      loadMore();
    }
  };

  return (
    <div style={styles.container}>
      {/* Header + Search */}
      <div style={styles.header}>
        <span style={styles.headerTitle}>🎞 GIFs</span>
        <Input
          size="small"
          autoFocus
          allowClear
          prefix={<SearchOutlined style={{ color: "#667eea" }} />}
          placeholder="Search GIFs..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={styles.searchInput}
        />
        <button
          style={styles.closeBtn}
          onClick={onClose}
          aria-label="Close GIF picker"
        >
          ✕
        </button>
      </div>

      {/* Scrollable Body */}
      <div style={styles.body} onScroll={handleScroll}>
        {/* ─── Top GIFs (Always-available Local Manifest) ───────────────── */}
        {loadingLocal ? (
          <div style={styles.inlineStatus}>
            <Spin size="small" />
            <span style={styles.stateText}>Loading top GIFs…</span>
          </div>
        ) : (
          localGifs.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionLabel}>Top GIFs</div>
              <div style={styles.grid}>
                {localGifs.map((gif) => (
                  <GifTile
                    key={gif.id || gif.name}
                    gif={gif}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            </div>
          )
        )}

        {/* ─── Latest / Online GIFs ─────────────────────────────────────── */}
        <div style={styles.section}>
          {(onlineGifs.length > 0 || loadingOnline) && (
            <div style={styles.sectionLabel}>
              {query.trim() ? "Search Results" : "Latest GIFs"}
            </div>
          )}

          {onlineGifs.length > 0 && (
            <div style={styles.grid}>
              {onlineGifs.map((gif) => (
                <GifTile
                  key={gif.id || gif.name}
                  gif={gif}
                  onSelect={onSelect}
                />
              ))}
            </div>
          )}

          {(loadingOnline || loadingMore) && (
            <div style={styles.inlineStatus}>
              <Spin size="small" />
              <span style={styles.stateText}>Loading latest GIFs…</span>
            </div>
          )}

          {!loadingOnline && !loadingMore && onlineExhausted && (
            <div style={styles.endNotice}>No more GIFs</div>
          )}
        </div>
      </div>
    </div>
  );
}

function GifTile({ gif, onSelect }) {
  const [hovered, setHovered] = React.useState(false);

  return (
    <button
      onClick={() => onSelect(gif)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...styles.tile,
        ...(hovered ? styles.tileHovered : {}),
      }}
      title={gif.label || gif.name}
    >
      <img
        src={gif.previewUrl || gif.url}
        alt={gif.label || gif.name}
        style={styles.tileImg}
        loading="lazy"
      />
    </button>
  );
}

const styles = {
  container: {
    background: "#10101e",
    borderTop: "1px solid #1e1e3a",
    display: "flex",
    flexDirection: "column",
    maxHeight: 300,
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: "8px 14px",
    borderBottom: "1px solid #1e1e3a",
    flexShrink: 0,
  },
  headerTitle: {
    color: "#a78bfa",
    fontWeight: 600,
    fontSize: 13,
    letterSpacing: 0.3,
    whiteSpace: "nowrap",
  },
  searchInput: {
    flex: 1,
    background: "#1a1a2e",
    border: "1px solid #2a2a4a",
    color: "#fff",
    borderRadius: 8,
  },
  closeBtn: {
    background: "none",
    border: "none",
    color: "#555",
    cursor: "pointer",
    fontSize: 14,
    padding: "2px 6px",
    borderRadius: 4,
    lineHeight: 1,
    transition: "color 0.15s",
  },
  body: {
    overflowY: "auto",
    flex: 1,
    padding: "10px 12px",
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
  },
  sectionLabel: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  inlineStatus: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: "12px 0",
  },
  stateText: {
    color: "#666",
    fontSize: 12,
  },
  endNotice: {
    textAlign: "center",
    color: "#555",
    fontSize: 12,
    padding: "10px 0 4px",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(90px, 1fr))",
    gap: 8,
  },
  tile: {
    background: "#1a1a2e",
    border: "1px solid #2a2a4a",
    borderRadius: 8,
    overflow: "hidden",
    cursor: "pointer",
    padding: 0,
    aspectRatio: "1 / 1",
    transition: "border-color 0.15s, transform 0.12s",
  },
  tileHovered: {
    borderColor: "#667eea",
    transform: "scale(1.04)",
  },
  tileImg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  },
};

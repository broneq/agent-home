#!/usr/bin/env bash
set -euo pipefail

mkdir -p src

cat > package.json <<'JSON'
{
  "name": "shop-ui",
  "type": "module",
  "dependencies": { "@tanstack/react-query": "5.62.0", "react": "19.0.0", "react-dom": "19.0.0" }
}
JSON

cat > src/Products.jsx <<'JS'
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

export function Products() {
  const [filter, setFilter] = useState("");
  const { data = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => fetch("/api/products").then((response) => response.json()),
  });
  return (
    <>
      <input value={filter} onChange={(event) => setFilter(event.target.value)} />
      {data.filter(({ name }) => name.includes(filter)).map(({ id, name }) => <p key={id}>{name}</p>)}
    </>
  );
}
JS

git init -q -b main
git add -A
git -c user.name=eval -c user.email=eval@example.com commit -qm "app"

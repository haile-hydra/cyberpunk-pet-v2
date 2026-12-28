# Histórico de versões

Versões do cache do PWA (`sw.js`), do mais recente para o mais antigo.
Só entra aqui o que foi realmente publicado.

## v2-22 — 2026-12-28

- Neon Catch pausa sozinho quando a app vai para segundo plano
  (`visibilitychange`): o relógio do minijogo já não continua a correr
  sem o jogador ver, e os listeners são removidos ao terminar/parar.
- Missões diárias persistentes: ao carregar, o estado do dia é gravado,
  por isso recarregar a página não sorteia missões nem bónus outra vez.

## v2-21 — 2026-12-25

- Scroll robusto no telemóvel/iframe: as páginas rolam com o documento,
  corrigindo a escolha de mascota em que a Lumi ficava inalcançável.
  Confirmado no telemóvel depois da publicação.

## v2-20 — 2026-12-25

- Segurança: listeners de teclado dos minijogos removidos ao terminar,
  importação de save sanitizada e limites a pets personalizados.

## v2-19 — 2026-12-25

- Scroll nas páginas no mobile, incluindo a escolha de mascota.

// Filtrerer items, så hver gren kun får sin slags handling.
const KIND = /*@KIND@*/;
return $input.all().map((it, index) => ({ json: it.json, pairedItem: { item: index } })).filter((it) => it.json.kind === KIND);

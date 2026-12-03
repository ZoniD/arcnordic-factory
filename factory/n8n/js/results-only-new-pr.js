// Kun resultater, der skal have en ny pull request.
return $input.all().map((it, index) => ({ json: it.json, pairedItem: { item: index } })).filter((it) => it.json.pr);

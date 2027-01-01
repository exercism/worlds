import assert from "node:assert/strict";
import { test } from "node:test";
import { Name } from "./generate";
import { render } from "./template";

const data = {
  World: new Name("space_invaders"),
  Stub: [],
  Functions: [
    { Name: new Name("move_left"), Args: [], Returns: "" },
    { Name: new Name("is_alien_above"), Args: [{ Name: new Name("row"), Type: "number" }], Returns: "boolean" }
  ]
};

const cases: [string, string, string][] = [
  ["names", "{{.World}} {{.World.Pascal}} {{.World.Kebab}} {{.World.UpperSnake}} {{.World.Flat}} {{.World.Camel}}", "space_invaders SpaceInvaders space-invaders SPACE_INVADERS spaceinvaders spaceInvaders"],
  ["a method on a method", "{{(index .Functions 1).Name.Predicate.Kebab}}", "alien-above"],
  ["trimming", "a  {{- 1 -}}  b\n{{- /* a comment */ -}}\n c", "a1bc"],
  ["range with an index", "{{range $i, $f := .Functions}}{{if $i}}, {{end}}{{$f.Name}}{{end}}", "move_left, is_alien_above"],
  ["range with an element", "{{range $f := .Functions}}{{$f.Name.Camel}} {{end}}", "moveLeft isAlienAbove "],
  ["range with else", "{{range .Stub}}x{{else}}none{{end}}", "none"],
  ["else if", `{{range .Functions}}{{if eq .Returns "number"}}n{{else if eq .Returns "boolean"}}b{{else}}-{{end}}{{end}}`, "-b"],
  ["eq with several values", `{{if eq .World.Pascal "Maze" "SpaceInvaders"}}yes{{end}}`, "yes"],
  ["assigning to a variable from a range", "{{$found := false}}{{range .Functions}}{{if .Args}}{{$found = true}}{{end}}{{end}}{{$found}}", "true"],
  ["a variable ends with its block", "{{$x := 1}}{{if true}}{{$x := 2}}{{$x}}{{end}}{{$x}}", "21"],
  ["and and or return a value", `{{or "" "b"}} {{and "a" ""}}. {{and "a" "c"}}`, "b . c"],
  ["not, len, ne and lt", `{{not .Stub}} {{len .Functions}} {{ne 1 2}} {{lt 1 2}}`, "true 2 true true"],
  ["slice", `{{slice (printf "%s" .World) 1}} {{slice .World.Pascal 0 1}}`, "pace_invaders S"],
  ["printf with a width", `[{{printf "%*s." 3 ""}}]`, "[   .]"],
  ["define and template", `{{define "name"}}<{{.}}>{{end -}}\n{{range .Functions}}{{template "name" .Name}}{{end}}`, "<move_left><is_alien_above>"],
  ["a template has its own $", `{{define "w"}}{{$}}{{end}}{{template "w" "in"}} {{$.World}}`, "in space_invaders"],
  ["string literals", `{{"{{"}}{{"}}"}} {{"a\\tb"}} {{\`raw\\n\`}}`, "{{}} a\tb raw\\n"],
  ["with", `{{with index .Functions 0}}{{.Name}}{{end}}`, "move_left"]
];

for (const [name, source, want] of cases) {
  test(name, () => assert.equal(render(name, source, data), want));
}

test("an unknown field fails", () => {
  assert.throws(() => render("t", "{{.Missing}}", data), /can't evaluate field Missing/);
});

test("an unknown function fails", () => {
  assert.throws(() => render("t", "{{upper .World}}", data), /function "upper" not defined/);
});

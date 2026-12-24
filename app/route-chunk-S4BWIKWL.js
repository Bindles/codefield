import{g as a}from"./route-chunk-E6BRWUD7.js";import{b as U}from"./route-chunk-QZLCOSGY.js";var e=r=>({type:"prose",text:r}),n=(r,i="",u={})=>({type:"code",language:"go",code:r,caption:i,...u}),d=(r,i="")=>n(r,i,{runnable:!1,label:"Does not compile"}),A=(r,i="")=>n(r,i,{runnable:!1,label:"Fails at run time"}),v=(r,i="",u="Shell")=>({type:"code",language:"bash",code:r,caption:i,label:u,runnable:!1}),C=(r,i,u="",g="")=>({type:"code",language:r,code:i,caption:u,runnable:!1,...g?{label:g}:{}}),s=(r,i,u="tip")=>({type:"callout",title:r,text:i,tone:u}),ae=r=>{let i=2166136261;for(let u=0;u<r.length;u+=1)i=Math.imul(i^r.charCodeAt(u),16777619);return i>>>0},t=(r,i,u,g)=>{let h=i.length?ae(r+"|"+i.join("|"))%i.length:0,p=i.map((b,f)=>i[(f+h)%i.length]);return{type:"quiz",question:r,options:p,answer:(u-h+i.length)%i.length,explain:g}},re=(r,i,u="Say the rule in one sentence, then trace one tiny example by hand before revealing the answer.")=>({type:"retrieval",prompt:r,answer:i,hint:u}),j=r=>String(r).replace(/[&<>]/g,i=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[i]),ie=r=>j(r).replace(/`([^`]+)`/g,"<code>$1</code>"),se=(r,i="Practice ladder")=>({type:"callout",tone:"note",title:i,html:"<ol>"+r.map(u=>`<li>${ie(u)}</li>`).join("")+"</ol>"}),oe=(r,i="120-minute seminar")=>({type:"callout",tone:"note",title:i,html:"<ol>"+r.map(u=>`<li>${j(u)}</li>`).join("")+"</ol>"}),le=(r,i="")=>s("Book map",`Read alongside The Go Programming Language, ${r}; Effective Go; and the official Go documentation.${i?" "+i:""} Every explanation and exercise here is original.`),ce=/\nimport\s*\(([\s\S]*?)\)\n/,de=/\nimport\s+((?:\w+\s+)?"(?:[^"\\]|\\.)*")\n/,ue=r=>{let i=r.match(/^(\w+)\s+/)?.[1];return i||(r.match(/"([^"]+)"/)?.[1]||"").split("/").pop()},he=r=>String(r).replace(/\s+/g," ").replace(/\*\//g,"* /").trim();function B(r,i,u,g){let h=r.indexOf(`
func main() {`);if(h<0)return g;let p=r.slice(0,h),b=[],f=p.match(ce);if(f){for(let y of f[1].split(`
`)){let m=y.trim();m&&b.push(m)}p=p.slice(0,f.index)+p.slice(f.index+f[0].length)}let k=p.match(de);k&&(b.push(k[1].trim()),p=p.slice(0,k.index)+p.slice(k.index+k[0].length));let x=[],T=[],S=r.slice(h+14).split(`
`).slice(1);for(let y of S){let m=y.trim();if(!m)continue;if(m==="}"||!/^(?:\w+(?:\s*,\s*\w+)*\s*:=|var\s+\w+|const\s+\w+)/.test(m)||(m.match(/{/g)||[]).length!==(m.match(/}/g)||[]).length)break;let z=m.match(/^(?:var|const)?\s*[\w,\s]+?\s*(?::=|=)\s*(.+)$/);if(z){let I=z[1].trim();if(!/^(?:make\(|new\(|\[|\{|map\[|&?\w+(?:\[[^\]]*\])?\{|\"(?:[^\"\\]|\\.)*\"|`[^`]*`|'(?:[^'\\]|\\.)*'|-?\d|true$|false$|nil$)/.test(I))break}x.push(m);let G=m.match(/^(?:var|const)\s+(\w+)/);if(G)T.push(G[1]);else{let I=m.match(/^([^:=]+?)\s*:=/);if(I)for(let F of I[1].split(",")){let q=F.trim();q!=="_"&&/^\w+$/.test(q)&&T.push(q)}}if(x.length>=2)break}let E=(p+`
`+x.join(`
`)).replace(/`[^`]*`/g,""),P=b.filter(y=>{let m=ue(y);return m==="_"||m==="."?!0:new RegExp("\\b"+m+"\\b").test(E)});P.some(y=>/"fmt"/.test(y))||P.unshift('"fmt"'),p=p.replace(/(package\s+\w+[^\n]*\n)/,`$1
import (
    `+P.join(`
    `)+`
)
`);let O=x.length?`
    `+x.join(`
    `):"",D=T.length?`
    _ = `+T.join(`
    _ = `):"";return p.trimEnd()+`

func main() {`+O+D+`
    // TODO: `+he(i)+`
    fmt.Println("TODO: finish the `+u+`")
}
`}var o=(r,i,u,g,h,p,b)=>({type:"lab",title:r,task:i,language:"go",starter:/TODO: finish the lab/.test(u)?B(p,i,"lab",u):u,expected:g,hints:h,solution:p,loot:b}),l=(r,i,u,g,h)=>({language:"go",prompt:r,starter:/TODO: finish the checkpoint/.test(i)?B(h,r,"checkpoint",i):i,expect:typeof u=="string"?{kind:"output",value:u}:u,hints:g,solution:h});function c({id:r,number:i,title:u,summary:g,tags:h,level:p="advanced",minutes:b=120,objectives:f,body:k,underHood:x,compare:T,retrieval:S,drill:E,agenda:P,book:O,checkpoint:D,problem:y}){return{id:r,title:`Seminar ${String(i).padStart(2,"0")} \xB7 ${u}`,summary:g,level:p,minutes:b,language:"go",tags:["Go",...h],objectives:f,sections:[...k,s("Under the hood",x,"note"),s("From another language",T,"note"),re(S.prompt,S.answer,S.hint),se(E),oe(P),le(O)],checkpoint:D,problem:y}}var L=[c({id:"god-01-toolchain",number:1,title:"The go command is the laboratory",summary:"Read go.mod as a contract, use the build cache and build tags deliberately, and turn go env, go list, go vet, and go test into questions you can answer quickly.",tags:["Toolchain","Modules","Build tags","Diagnostics"],objectives:["Explain what go run, go build, go install, go test, go vet, and go list each produce.","Read go.mod, go.sum, GOFLAGS, GOCACHE, and a build tag as parts of one build plan.","Diagnose a package that builds for one platform but not another without guessing."],body:[e("The `go` command is not a single command with subcommands bolted on. It is a build planner: it reads a module graph, selects packages, chooses a target platform, computes a cache key, invokes the compiler and linker, and then may run the result. `go run` is the short path from source to a process; `go build` stops at an executable or archive; `go test` builds a separate test binary; `go vet` runs analyzers over the typed program; `go list` answers questions about the graph without compiling everything. When a build behaves strangely, ask which of those stages you are actually in."),e("A module is a tree of packages with one `go.mod` at its root. The module path is both an import prefix and an identity: if the module is `example.com/ledger`, the package in `internal/store` is imported as `example.com/ledger/internal/store`. `go.mod` records the module path, the Go language version, the direct requirements, and optional replacements. `go.sum` records checksums for module content. The language version is not the same as the installed toolchain; a `go 1.24` directive says which language semantics the module expects, while `toolchain go1.27.4` can request a newer toolchain without changing the language version."),e("The build cache is keyed by source content, compiler version, target, build tags, and flags, not by directory timestamps. That is why changing a build tag can rebuild a package even when no `.go` file was edited. `GOCACHE` points at the cache; `GOFLAGS` supplies defaults such as `-trimpath`; `GOOS` and `GOARCH` select a target. `go env -w` writes user defaults, while `GOFLAGS=-mod=readonly` in CI prevents a build from silently editing `go.mod`. Keep machine-specific paths out of a committed `go.env` and put the project contract in `go.mod` instead."),n(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    parts := []string{"example.com", "ledger", "internal", "store"}
    fmt.Println(strings.Join(parts, "/"))
    fmt.Println("go test ./...")
}`,"A module path is just the stable import prefix. The package name inside the directory can differ, but callers import the path."),e("Build tags are compile-time predicates. A file beginning with `//go:build linux && amd64` participates only when both conditions are true. The older `// +build` form is historical; new code should use `//go:build`. Tags are not configuration values and should not become a hidden feature-flag system. Use them for real platform differences: syscall wrappers, cgo alternatives, or test-only fixtures. The test tag is special: a file with `//go:build integration` is skipped unless `go test -tags=integration` is used, which keeps slow or destructive tests out of the default loop."),v(`go env GOPATH GOMODCACHE GOCACHE GOOS GOARCH
go list -m all
go list -f '{{.ImportPath}} {{.GoFiles}}' ./...
go build -trimpath -o bin/ledger ./cmd/ledger
go test -run TestLedger -count=1 ./internal/...
go vet ./...
GOOS=linux GOARCH=arm64 go build ./cmd/ledger`,"`go list` is the inspection tool: it prints package metadata without running the program. `-trimpath` removes local absolute paths from the binary, which makes builds easier to reproduce."),e("The standard project layout is a convention, not a compiler rule. `cmd/ledger/main.go` holds a small entry point; `internal/` holds packages that only this module may import; `pkg/` is optional and often unnecessary; tests live beside the code they test, with `_test.go`. `internal` is enforced by the Go tool, not by style. A library should expose a small root package and keep implementation packages under `internal/`. A binary should parse flags, configure dependencies, and call a `run` function; the `run` function should be testable without `os.Exit`."),n(String.raw`package main

import "fmt"

type store struct{ count int }

func (s *store) Add(n int) { s.count += n }

func main() {
    s := &store{}
    for _, n := range []int{2, 3, 5} {
        s.Add(n)
    }
    fmt.Println(s.count)
}`,"A package is a compilation boundary. Unexported identifiers such as store and count are visible only inside that package; exported identifiers begin with an uppercase letter."),d(String.raw`package main

import "fmt"

func main() {
    fmt.Println("never reached")
}

func main() {}`,"compile error: main is redeclared in this block. A package has exactly one entry point named main, and two declarations with the same name cannot coexist."),s("Diagnose the environment before the code","Run `go env GOMOD`, `go env GOFLAGS`, and `go version` when a build differs between machines. `go env GOMOD` tells you whether you are inside a module at all. `go list -m` shows the selected module versions; `go mod graph` shows why a version was selected. A surprising compile error can be a toolchain mismatch, a build tag that excluded the file you expected, or a module cache with an old dependency. Check those facts before editing source.","warn"),t("Which command type-checks and runs tests but does not install a reusable binary?",["go install","go test","go build -o /usr/local/bin/app","go mod download"],1,"go test compiles a test binary in the cache and runs it; it does not install the package into GOBIN."),t("What does the go directive in go.mod control?",["The installed compiler binary","The language semantics the module expects","The operating system target","The module checksum"],1,"The go directive sets the language version and default toolchain behavior; GOOS/GOARCH select the target and go.sum holds checksums."),t("When should a build tag be used?",["To hide unfinished features from users","To select platform-specific or integration-only files","To choose a database at runtime","To replace environment variables"],1,"Build tags are compile-time file selection. Runtime configuration belongs in flags, environment variables, or config files."),o("Deep Lab \xB7 Name the build contract","Print three lines: the import path `example.com/ledger/store`, the target `linux/amd64`, and the test command `go test ./...`.",`package main

import "fmt"

func main() {
    // Print the three contract lines.
    fmt.Println("todo")
}`,`example.com/ledger/store
linux/amd64
go test ./...`,["Use one fmt.Println per line.","A slash-separated platform is just text here; GOOS and GOARCH are separate environment values."],`package main

import "fmt"

func main() {
    fmt.Println("example.com/ledger/store")
    fmt.Println("linux/amd64")
    fmt.Println("go test ./...")
}`,"The module path, target pair, and test command are three independent parts of a build plan. Naming them separately prevents \u201Cit works on my machine\u201D from becoming a single vague question.")],underHood:"The go command keeps a content-addressed action cache. For each build action it hashes the compiler version, flags, environment values that affect output, source files, and imported package archives. A cache hit reuses the archive; a miss recompiles. `go build -x` prints the underlying compile and link commands, and `go build -work` keeps the temporary work directory so you can inspect generated files. `-trimpath` removes absolute source paths from the binary; `-buildvcs=false` avoids embedding VCS metadata when the repository state is unavailable.",compare:"Cargo separates manifest resolution, compilation, and test execution but hides more of the linker; npm treats the package manager and runtime as separate ecosystems. Go deliberately combines module resolution, compilation, testing, vetting, and documentation in one command. The cost is a large command surface; the benefit is that a new contributor needs one tool and one module file to reproduce the build.",retrieval:{prompt:"A file is present but `go build` behaves as if it does not exist. Name the three facts you check before changing the source.",answer:"First, whether the file is excluded by a `//go:build` constraint for the current GOOS, GOARCH, or tags. Second, whether the package directory is actually included by the pattern you passed to the go command. Third, whether the module or workspace root is the one you think it is, using `go env GOMOD` and `go list`. A file can be present and still be outside the selected build.",hint:"Think about compile-time selection, package patterns, and the module root."},drill:["Create a module, add a `cmd/tool` package, and run it with `go run ./cmd/tool` rather than from inside the directory.","Add a file with `//go:build linux` and confirm `go list` excludes it on Windows while `GOOS=linux go list` includes it.","Break an import path, run `go list`, and identify whether the failure is resolution or compilation.","Run `go build -trimpath -x` and find the compile command for one package in the output."],agenda:["Minutes 0\u201320: create a module and a command package; inspect go.mod, go.sum, and go env.","Minutes 20\u201345: run build, run, test, vet, and list; write one sentence for each output.","Minutes 45\u201370: add a build-tagged file and prove which target includes it.","Minutes 70\u201395: solve the module-path problem and implement the printed contract.","Minutes 95\u2013120: answer the retrieval prompt from memory, then reproduce one cache miss with `-x`."],book:"chapters 1 and 10, plus the go command documentation",checkpoint:l("Print the words `module`, `build`, and `test`, each on its own line.",`package main

import "fmt"

func main() {
    fmt.Println("module")
    fmt.Println("build")
}`,`module
build
test`,["One fmt.Println per word.","Add the missing third line."],`package main

import "fmt"

func main() {
    fmt.Println("module")
    fmt.Println("build")
    fmt.Println("test")
}`),problem:"god-module-path"}),c({id:"god-02-values",number:2,title:"Values, zero values, and the width of a decision",summary:"Choose numeric widths from the domain, understand constants and iota, and keep bytes, runes, strings, and floats from silently changing meaning at a boundary.",tags:["Types","Integers","Floats","Runes","Constants"],objectives:["Use Go zero values and composite literals without hiding uninitialized state.","Choose integer widths and conversions from range, overflow, and wire-format requirements.","Explain the difference between byte, rune, string length, and character count."],body:[e('Go gives every variable a zero value. An `int` is `0`, a `string` is `""`, a `bool` is `false`, a pointer is `nil`, and a struct is the zero value of each field. This is not a convenience detail; it is a design constraint. A zero value should be useful whenever possible. A `bytes.Buffer` is ready to use, a `sync.Mutex` is unlocked, and a `nil` slice can be appended to. A zero value that panics or silently means \u201Cunconfigured\u201D pushes complexity onto every caller.'),e("Numeric widths are a domain decision. `int` is machine-sized and the default for counts and indexes; `int64` is a wire and time.Duration width; `int32` often appears in APIs and rune values; `byte` is an alias for `uint8`. Unsigned types are not \u201Csafer\u201D: subtracting below zero wraps to a huge value. Choose a width because the value has a range, a protocol, or an interoperability requirement. Convert at the boundary, validate before converting, and keep the rest of the program in one clear domain type."),n(String.raw`package main

import "fmt"

type Weekday int

const (
    Sunday Weekday = iota
    Monday
    Tuesday
)

func main() {
    var count int
    var label string
    var ready bool
    fmt.Printf("%d %q %t\n", count, label, ready)
    fmt.Println(Sunday, Monday, Tuesday)
    fmt.Println(float64(7) / 2)
}`,"The zero values are 0, the empty string, and false. iota numbers the constants from zero; float64 division keeps the fractional part."),e("Constants in Go are untyped until they are used, and they are evaluated with arbitrary precision. `const big = 1 << 40` is fine even on a 32-bit target until you force it into an `int`. A typed constant must fit its type at compile time. The compiler rejects both `var b byte = 300` and the constant conversion `byte(300)`: a constant conversion is checked for representability, not silently truncated. Truncation appears only when the value is non-constant, as in `byte(n)` for an `int` variable `n`. Conversions are not validations. At an input boundary use `strconv.Atoi`, `ParseInt`, or a range check first, then convert to the narrower type with a documented policy."),e("Strings are immutable byte sequences, conventionally UTF-8. `len(s)` counts bytes, `s[i]` returns a byte, and `for i, r := range s` decodes runes. A rune is an alias for `int32` and represents one Unicode code point. A grapheme cluster, such as an emoji with a skin-tone modifier, may contain several runes. Use `utf8.RuneCountInString` when you mean code points and `strings` or `unicode` packages when you mean user-visible text. Never slice a string at an arbitrary byte index unless you know the boundary is ASCII or have validated the rune boundary."),n(String.raw`package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    text := "gö"
    fmt.Println(len(text), utf8.RuneCountInString(text))
    for i, r := range text {
        fmt.Println(i, string(r))
    }
    b := []byte(text)
    fmt.Println(b[0], b[1])
}`,"g is one byte, \xF6 is two bytes in UTF-8. The range index is a byte offset; the value is a rune."),e("Floats are IEEE-754 values. `0.1 + 0.2` is not exactly `0.3`; compare with a tolerance or use integer units for money. `math.NaN()` is not equal to itself, so `x != x` detects it. `math.Inf` propagates through arithmetic. `float32` has roughly seven significant decimal digits; use it for storage or graphics only when that precision is acceptable. `strconv.FormatFloat` makes formatting explicit, and `math.Round` is not the same as formatting to two decimals. A price is usually an integer number of cents, not a float."),d(String.raw`package main

import "fmt"

func main() {
    var small int8 = 200
    fmt.Println(small)
}`,"compile error: cannot use 200 (untyped int constant) as int8 value in variable declaration (overflows). The literal is checked at compile time; a conversion would truncate instead of validating."),s("Zero values are API decisions","A `bufio.Scanner` zero value is not usable because its buffer and reader are nil; it must be created with a constructor. A `http.Client` zero value is usable and means \u201Cuse sensible defaults.\u201D When designing a type, ask whether its zero value is valid. If not, provide a constructor and keep the fields unexported so callers cannot create an invalid value by accident. That is a stronger guarantee than a comment that says \u201Ccall New first.\u201D","note"),t("What is the zero value of a string?",["nil",'""',"0","undefined"],1,"A string zero value is the empty string, not nil. A nil string is not a legal Go value."),t('Why is `len("g\xF6")` usually 3 while the text has 2 characters?',["Go counts runes by default","len counts bytes in the UTF-8 encoding","\xF6 is always two runes","Strings are UTF-16"],1,"len operates on bytes. \xF6 is encoded as two UTF-8 bytes; use utf8.RuneCountInString for code points."),t("Which operation reports an out-of-range value instead of truncating it?",["byte(n) where n is an int variable","int32(n) where n is an int64 variable","strconv.ParseInt with a bit size","float64(n) / 2"],2,"ParseInt with a bit size can report an out-of-range error. A conversion only reinterprets bits and may truncate a non-constant value."),o("Deep Lab \xB7 Make zero values visible","Declare a bool, an int, and a string without assigning them, then print them on one line separated by `|` using `%v|%d|%q`.",`package main

import "fmt"

func main() {
    // TODO: Declare a bool, an int, and a string without assigning them, then print them on one line separated by '|' using '%v|%d|%q'.
    fmt.Println("TODO: finish the lab")
}`,'false|0|""',["Use fmt.Printf with the three verbs.","The values already exist; you only need to print them."],`package main

import "fmt"

func main() {
    var ok bool
    var n int
    var text string
    fmt.Printf("%v|%d|%q\\n", ok, n, text)
}`,"A zero value is not \u201Cuninitialized\u201D; it is the defined default. Good Go types make that default meaningful, and a constructor is required only when it cannot be.")],underHood:"`int` is 32 bits on a 32-bit target and 64 bits on a 64-bit target; `uintptr` is wide enough to hold a pointer but is not a pointer. Struct fields are aligned to their type, so field order can add padding; `unsafe.Sizeof` includes it. A string header is a pointer plus a length; a slice header adds capacity. Converting a string to `[]byte` copies, while `unsafe.String` and `unsafe.Slice` can create a view without copying \u2014 with lifetime rules that the compiler cannot fully check.",compare:"Rust requires initialization before use and distinguishes `usize` indexes from integer widths at the type level. C lets you read uninitialized memory and leaves signed overflow undefined. Go chooses defined zero values and defined two\u2019s-complement wrapping for unsigned arithmetic, but still requires you to choose widths and conversions. The zero-value rule removes a class of bugs; it does not remove the need to model ranges.",retrieval:{prompt:"You receive an `int64` from JSON and need a non-negative `int32` index. State the checks and conversions in order, and say why a direct cast is wrong.",answer:"First reject values below zero and above math.MaxInt32, and check that the value fits the target `int` if the index will be used as an `int`. Then convert to `int32` only after the range check. A direct cast can wrap or truncate: on a 64-bit machine it silently changes a large value, and on a 32-bit target the meaning of `int` itself changes. Validation belongs before conversion because conversions do not report failure.",hint:"Range check first, convert second, and remember that int is platform-sized."},drill:["Print the size of int, int64, byte, rune, and string with unsafe.Sizeof or the language spec.","Create a typed constant that overflows int8 and observe the compile error; then make the truncation explicit with a conversion.","Range over a string containing an accented character and print both byte offsets and runes.","Compute 0.1 + 0.2 and compare it with 0.3 using a tolerance; print both results."],agenda:["Minutes 0\u201320: run the zero-value and iota examples; predict every printed value first.","Minutes 20\u201345: write a small range validator for an int64 to int32 conversion.","Minutes 45\u201370: inspect a UTF-8 string by bytes and runes; explain a slice boundary failure.","Minutes 70\u201395: solve the clamp problem and document its overflow policy.","Minutes 95\u2013120: answer the retrieval prompt from memory and write three boundary tests."],book:"chapters 2, 3, and 7, especially the sections on constants, strings, and conversions",checkpoint:l('Declare `var n int`, `var word string`, and `var ok bool`; print them as `0 "" false` using `%d`, `%q`, and `%t`.',`package main

import "fmt"

func main() {
    // TODO: Declare 'var n int', 'var word string', and 'var ok bool'; print them as '0 "" false' using '%d', '%q', and '%t'.
    fmt.Println("TODO: finish the checkpoint")
}`,'0 "" false',["The verbs are already in the correct order.","Do not assign the variables; print their zero values."],`package main

import "fmt"

func main() {
    var n int
    var word string
    var ok bool
    fmt.Printf("%d %q %t\\n", n, word, ok)
}`),problem:"god-clamp-byte"}),c({id:"god-03-functions",number:3,title:"Functions, multiple results, and defer as a stack",summary:"Treat signatures as protocols, use named results and multiple returns without abusing them, and understand exactly when deferred work runs and what recover can see.",tags:["Functions","Defer","Panic","Closures","Errors"],objectives:["Read a function signature as a caller contract, including result order and error conventions.","Use defer, named results, variadics, and closures without hiding control flow.","Decide when a panic is appropriate and when a returned error is required."],body:[e("A Go function signature is a protocol. Parameters are positional, results are positional, and the error convention is explicit: a function that can fail usually returns a value and an `error`, with the error last. Multiple results are not exceptions; they are ordinary values that the caller must handle. A named result gives the function a variable to assign and can be modified by a deferred function, which is occasionally elegant and often a source of surprise. Prefer explicit local variables and a clear final return unless the names genuinely document the result."),e("`defer` schedules a call for the moment the surrounding function returns, whether it returns normally or panics. Deferred calls run in last-in, first-out order. Their arguments are evaluated immediately, but the call happens later. That distinction matters: `defer file.Close()` captures the file value now; `defer func(){ fmt.Println(file.Name()) }()` evaluates the body later. Use defer for cleanup that must happen on every exit path: unlock, close, cancel, flush. Do not use defer inside a large loop to postpone cleanup until the function ends; wrap each iteration in a function or close explicitly."),n(String.raw`package main

import (
    "fmt"
    "strconv"
)

func parseCount(text string) (int, error) {
    n, err := strconv.Atoi(text)
    if err != nil {
        return 0, fmt.Errorf("parse count %q: %w", text, err)
    }
    return n, nil
}

func main() {
    n, err := parseCount("42")
    fmt.Println(n, err)
    _, err = parseCount("forty-two")
    fmt.Println(err)
}`,"The error is the second result and wraps the original failure. Callers can inspect it without parsing the message."),e("Variadic parameters collect zero or more arguments into a slice. `sum(values ...int)` can be called with `sum()`, `sum(1, 2)`, or `sum(existing...)`. The slice is a fresh view for the call, so appending inside does not change the caller\u2019s slice header. A variadic function can be harder to read when the variadic part is not truly optional; if the caller always passes one value, use a normal parameter. The same rule applies to options: a small options struct is often clearer than five optional booleans."),n(String.raw`package main

import "fmt"

func total(values ...int) (sum int) {
    for _, value := range values {
        sum += value
    }
    return
}

func main() {
    fmt.Println(total(1, 2, 3))
    func() {
        defer fmt.Println("cleanup 1")
        defer fmt.Println("cleanup 2")
        fmt.Println("body")
    }()
}`,"The named result starts at zero; the bare return returns it. Defers run in reverse order after the body: cleanup 2, then cleanup 1."),e("A closure captures variables, not copies of their values. That is useful for middleware and callbacks, but it creates a lifetime relationship: the captured variable escapes to the heap if the closure outlives the stack frame. In a loop, the closure captures the loop variable, not a snapshot, unless you shadow it inside the iteration. Go 1.22 changed range-loop variable semantics so each iteration gets a fresh variable for `for range`; older code often contains an explicit `v := v` for this reason. Understand the version boundary instead of cargo-culting the shadow."),e("Panic is for programmer errors and unrecoverable invariants, not for expected input failures. A missing configuration file, a bad user request, or a downstream timeout should be an error. A nil pointer that indicates a broken constructor, an impossible enum value, or an out-of-range index from a bug may panic. `recover` only works in a deferred function directly in the panicking goroutine; it cannot rescue another goroutine. A library should not recover a panic and return it as an error unless the API explicitly promises that boundary. Let panics crash the process where possible."),d(String.raw`package main

import "fmt"

func divide(a, b int) (int, error) {
    if b == 0 {
        return 0
    }
    return a / b, nil
}

func main() {
    fmt.Println(divide(6, 2))
}`,"compile error: not enough return values. The function promises two results, but the zero-divisor branch returns one. Every path must satisfy the same signature."),s("Deferred arguments are evaluated now","In `defer closeConn(conn, time.Now())`, the timestamp is captured when the defer statement executes, not when the function returns. This is useful for measuring duration (`start := time.Now(); defer func(){ log.Println(time.Since(start)) }()`) and dangerous when you intended to read a variable after later mutations. If the deferred function needs the final value, close over the variable and read it inside the deferred body.","note"),t("In what order do three deferred calls run?",["First to last","Last to first","Alphabetically","Only on panic"],1,"Defers form a stack: the last defer registered is the first to run when the function returns."),t("What does a named result variable allow?",["It makes the function return early","A deferred function can modify the returned value","It removes the need for a return statement","It converts errors to panics"],1,"A named result is a local variable bound to the return slot; a deferred closure can observe and change it before the function completes."),t("When is a panic preferable to an error?",["When a file is missing","When an API request is malformed","When a programmer invariant is broken","When a network times out"],2,"Expected operational failures are errors. Panics are for states the program cannot continue past, such as a violated internal invariant."),o("Deep Lab \xB7 Defer is a stack","Print `body`, then defer `cleanup 2` and `cleanup 1` in the order that makes the deferred output appear as `cleanup 2` then `cleanup 1`.",`package main

import "fmt"

func main() {
    defer fmt.Println("cleanup 1")
    // Add the body line and the second defer.
}`,`body
cleanup 2
cleanup 1`,["The last defer runs first.","Register cleanup 2 after cleanup 1, then print body."],`package main

import "fmt"

func main() {
    defer fmt.Println("cleanup 1")
    defer fmt.Println("cleanup 2")
    fmt.Println("body")
}`,"Deferred calls are registered during execution and run in reverse order at return. Cleanup code can be local to the resource without a finally block.")],underHood:"A defer record stores the function value and arguments for later. Modern Go uses open-coded defers for many functions: the compiler emits inline cleanup paths rather than allocating a defer record on every call. A deferred closure that captures variables can force those variables to escape. Multiple return values are passed in registers or on the stack according to the ABI; they are not boxed into a tuple. The error convention costs nothing at runtime, but it makes failure visible in every signature.",compare:"Java, Python, and Ruby use exceptions that unwind implicitly; Rust uses `Result` and the `?` operator; Go uses explicit multiple returns and `if err != nil`. Go makes the failure path visible at every call site, at the cost of repetition. `defer` is Go\u2019s structured cleanup primitive, comparable to `try/finally` or RAII, but it is function-scoped rather than block-scoped and its call runs in reverse registration order.",retrieval:{prompt:"Explain why `defer` inside a loop can leak resources until the function returns, and show the two repairs.",answer:"A defer is attached to the surrounding function, not to the loop iteration. If a loop opens many files and defers each Close, every file stays open until the function exits, which can exhaust descriptors. The repairs are to move the work into a helper function per iteration so its defer runs at the end of that call, or to close the resource explicitly at the end of the iteration. Choose based on whether the cleanup must be guaranteed on early returns too.",hint:"Scope of defer versus scope of one loop iteration."},drill:["Write a function with two results where one result is an error; call it with both success and failure inputs.","Use three defers and predict their output before running.","Capture a loop variable in a closure and show the difference between Go 1.21 and Go 1.22 range semantics.","Write a function that recovers from a panic, logs it, and returns a normal error; explain why this boundary is unusual."],agenda:["Minutes 0\u201320: run the multiple-return and defer examples; predict the order.","Minutes 20\u201345: rewrite a function to use named results, then remove the names and compare readability.","Minutes 45\u201370: build a closure that captures a loop variable; test it under the current language version.","Minutes 70\u201395: solve the repeat-text problem with a clear boundary for non-positive counts.","Minutes 95\u2013120: answer the retrieval question and write a small table test for defer order."],book:"chapters 5 and 7, plus the sections on defer, panic, and recover in Effective Go",checkpoint:l("Write `total(values ...int) (sum int)` and print `total(2, 3, 5)`.",`package main

import "fmt"

func total(values ...int) (sum int) {
    // Add the values.
    return
}

func main() {
    fmt.Println(total(2, 3, 5))
}`,"10",["Range over values and add each one to sum.","The named result is returned by the bare return."],`package main

import "fmt"

func total(values ...int) (sum int) {
    for _, value := range values {
        sum += value
    }
    return
}

func main() {
    fmt.Println(total(2, 3, 5))
}`),problem:"god-repeat-text"}),c({id:"god-04-control",number:4,title:"Control flow without hidden state",summary:"Use if, for, switch, range, labels, and early returns so the condition that ends a loop or selects a branch is visible at the point of decision.",tags:["Control flow","Loops","Switch","Range","Labels"],objectives:["Choose for, range, while-style for, and switch forms from the shape of the problem.","Explain range semantics for slices, maps, strings, channels, and Go 1.22 loop variables.","Use early returns and labels to keep nested control flow readable."],body:[e("Go has one loop keyword: `for`. The three-part form `for i := 0; i < n; i++` is the familiar counted loop. The condition-only form `for condition` is a while loop. The bare `for {}` is an infinite loop that must exit through break, return, or panic. `range` is the idiomatic form for a sequence: it obtains the iteration values, handles the stopping condition, and avoids an index that can drift out of sync. Choose the form that states the stopping rule most directly; the number of keywords is intentionally small."),e("`if` accepts a short initialization before the condition: `if err := work(); err != nil`. The variable is scoped to the if/else chain, which keeps it out of the surrounding function. `switch` without an expression is a clean multi-way if; cases do not fall through by default, and each case can initialize its own value. `switch value := x.(type)` is the type-switch form for interfaces. Prefer an early return for invalid input: it flattens the happy path and makes the remaining preconditions explicit."),n(String.raw`package main

import "fmt"

func label(score int) string {
    if score < 0 || score > 100 {
        return "invalid"
    }
    switch {
    case score >= 90:
        return "A"
    case score >= 80:
        return "B"
    default:
        return "C"
    }
}

func main() {
    for _, score := range []int{95, 82, 61, -1} {
        fmt.Println(score, label(score))
    }
}`,"The switch has no expression; each case is a boolean condition. The early return removes the invalid range before the grading logic."),e("`range` over a slice yields index and value. Over a map it yields key and value in an unspecified order; if order matters, collect the keys and sort them. Over a string it yields byte offsets and runes, not sequential character indexes. Over a channel it receives until the channel is closed. With no variables (`for range values`) it simply repeats the right number of times. Go 1.22 gives each range iteration its own variable, so a closure created inside the loop captures the current value rather than the final one."),n(String.raw`package main

import "fmt"

func main() {
outer:
    for i := 0; i < 3; i++ {
        for j := 0; j < 3; j++ {
            if i*j == 2 {
                fmt.Println(i, j)
                break outer
            }
        }
    }
    for i, r := range "go" {
        fmt.Println(i, string(r))
    }
}`,"The label breaks both loops at once. The string range reports byte offsets: 0 for g and 1 for o because both are ASCII."),e("Labels are not goto. A label on a loop gives `break` and `continue` a target; `goto` can jump within a function but cannot jump over variable declarations or into another block, and it is rare in idiomatic code. A boolean flag often makes the exit condition harder to see than a labelled break. Conversely, a label on a deeply nested loop can be less clear than extracting the search into a function that returns early. Make control flow visible, not clever."),e("Every branch should have a reason to exist. A switch with a default that returns a zero value can hide a missing case; a switch over an enum should either cover every variant or fail loudly. A loop that mutates its own index is harder to reason about than one that lets range do it. An early `continue` is usually clearer than wrapping the rest of the body in an else. These are not style preferences: they determine whether the reader can see all the paths that reach a return."),d(String.raw`package main

import "fmt"

func main() {
    if 1 {
        fmt.Println("one")
    }
}`,"compile error: non-boolean condition in if statement. Go does not treat 0 or 1 as truthy; a condition must be a bool."),s("Range over a changing slice","The range expression is evaluated once. Appending inside the loop does not extend the iteration, and replacing an element does affect the value read later because the loop reads the underlying array through the slice. Mutating a map during range is allowed for deletion but adding entries may or may not be visited; do not rely on it. If the loop needs a stable snapshot, copy the keys or values first.","warn"),t('What does `for i, r := range "g\xF6"` report for the second iteration?',["i=1, r=\xF6","i=2, r=\xF6","i=1, r=byte 195","i=2, r=byte 182"],0,"The index is the byte offset where the rune begins: g occupies byte 0, so \xF6 begins at byte 1. The second value is the rune, not a byte."),t("What happens when a switch case has no fallthrough?",["Execution continues into the next case","The switch exits after the matching case","The program panics","The default runs as well"],1,"Go cases do not fall through implicitly; use an explicit fallthrough when that rare behavior is intended."),t("Why is a labelled break useful?",["It skips the remainder of the current iteration","It exits an outer loop from inside a nested loop","It restarts the loop","It converts a loop into a function"],1,"A label gives break a specific outer loop target, making the exit visible without a flag."),o("Deep Lab \xB7 Break the outer loop","Search pairs from 0 to 2 and print the first pair whose product is 2 as `1 2`, then stop both loops.",`package main

import "fmt"

func main() {
    // TODO: Search pairs from 0 to 2 and print the first pair whose product is 2 as '1 2', then stop both loops.
    fmt.Println("TODO: finish the lab")
}`,"1 2",["Use a label before the outer for.","When i*j == 2, print i and j, then break the label."],`package main

import "fmt"

func main() {
outer:
    for i := 0; i < 3; i++ {
        for j := 0; j < 3; j++ {
            if i*j == 2 {
                fmt.Println(i, j)
                break outer
            }
        }
    }
}`,"A labelled break makes a nested search exit intentional. The label is a name for the loop boundary, not a general jump.")],underHood:"The range loop over a string uses UTF-8 decoding; invalid bytes produce U+FFFD and consume one byte. Over a slice, range is compiled to an index loop with a copied length; appending cannot change the iteration count. Go 1.22 changed loop variable allocation so closures get a fresh variable per iteration, which can add an allocation only when the address escapes. A type switch compiles to a sequence of dynamic type checks; the order of cases can affect which interface match wins.",compare:"Python has `for ... in` and `while`; JavaScript has `for`, `for...of`, and `forEach`; Rust has `for` over iterators and `loop` with values. Go keeps one loop form and one switch form, relying on `range` and early returns for most traversal. The trade-off is less syntactic variety for more predictable control flow and fewer hidden iterator protocols.",retrieval:{prompt:"You need to stop an outer loop when an inner search finds a value. Compare a labelled break, a boolean flag, and extracting a function; state when each is the clearest.",answer:"A labelled break is clearest when the nested loops are short and the exit is genuinely local to the search. A boolean flag is acceptable when the outer loop has cleanup that must happen after the inner loop, but the flag becomes another piece of state to read. Extracting the search into a function with an early return is best when the search has a name and can be tested independently. The goal is to make the stopping condition visible without adding state that outlives the reason for it.",hint:"Local exit, cleanup, and testability are the three pressures."},drill:["Write a counted for loop, a condition-only for loop, and a range loop that produce the same output.","Range over a map and print keys; then collect and sort the keys to get a stable order.","Use a type switch to describe an int, a string, and a bool held in an any.","Replace a nested loop and flag with a labelled break, then with an extracted function."],agenda:["Minutes 0\u201320: run the switch and range examples; predict the byte offsets.","Minutes 20\u201345: rewrite a while-style loop as a range and explain what changed.","Minutes 45\u201370: build a type switch over any values and handle the default honestly.","Minutes 70\u201395: solve the fizz-count problem and test the boundaries 0, 3, 5, and 15.","Minutes 95\u2013120: answer the retrieval prompt and refactor one nested loop into a named search."],book:"chapters 3.5 and 4.2, plus the Go 1.22 loop-variable change notes",checkpoint:l("Print the numbers 0 through 4, but skip 2 using continue. Put each number on its own line.",`package main

import "fmt"

func main() {
    for i := 0; i < 5; i++ {
        fmt.Println(i)
    }
}`,`0
1
3
4`,["Add a condition before the print.","Use continue when i is 2."],`package main

import "fmt"

func main() {
    for i := 0; i < 5; i++ {
        if i == 2 {
            continue
        }
        fmt.Println(i)
    }
}`),problem:"god-fizz-count"}),c({id:"god-05-errors",number:5,title:"Errors are values with a contract",summary:"Design sentinel, wrapped, and typed errors; use errors.Is and errors.As correctly; and keep panic, recover, and process boundaries from swallowing failure.",tags:["Errors","Wrapping","Panic","Recover","Boundaries"],objectives:["Choose between a sentinel error, a typed error, and an opaque wrapped error.","Use errors.Is and errors.As without matching on message text.","Decide where to log, wrap, join, or terminate on an error path."],body:[e('An error in Go is an interface value with an `Error() string` method. That small contract is the whole type system for failure: the message is for humans, while identity and structure are for programs. A sentinel error is a package-level value such as `ErrNotFound`; callers compare with `errors.Is`. A typed error carries fields, such as a field name or a retry delay; callers extract it with `errors.As`. A wrapped error adds context while preserving the chain, using `fmt.Errorf("load config: %w", err)`. The message should read from the outside in, and the chain should remain inspectable.'),e("Do not use `err == ErrNotFound` once wrapping is possible. `errors.Is` walks the chain and also respects an `Is` method for custom matching. `errors.As` walks the chain looking for a target type, but the target must be a pointer to a type that implements error. `errors.Join` combines independent failures, which is useful for cleanup that encounters several problems. The one rule that prevents most error bugs: never branch on the text of an error message. Text is for people and may change; identity is the API."),n(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

type ValidationError struct{ Field string }

func (e ValidationError) Error() string {
    return "invalid " + e.Field
}

func validate(field string) error {
    if field == "" {
        return fmt.Errorf("validate: %w", ValidationError{Field: "name"})
    }
    return nil
}

func main() {
    err := validate("")
    var invalid ValidationError
    fmt.Println(err)
    fmt.Println(errors.As(err, &invalid), invalid.Field)
    fmt.Println(errors.Is(fmt.Errorf("lookup: %w", ErrNotFound), ErrNotFound))
}`,"errors.As extracts the typed error from the wrapped chain; errors.Is follows the chain to the sentinel. Neither one parses the message."),e('Errors should carry the context the caller needs and no more. A repository can return `ErrNotFound`; a service can wrap it as `load account 42: not found`; an HTTP handler can map that identity to 404. If the repository returned a generic `fmt.Errorf("database says no")`, the handler would have to parse text or guess. Operational errors, programmer errors, and user errors are different categories: a user error should become a validation response, a programmer error should fail loudly, and an operational failure may be retried or surfaced. Name the category in the API, not just in the log line.'),e("Panic is for broken invariants, not for expected failure. A nil pointer in a constructor that should never return nil is a panic; a missing file is an error. `recover` only works in a deferred function in the same goroutine, and recovering without a plan merely hides the stack. At a server boundary, a recover middleware can turn a panic into a 500 response and keep the process alive, but it must log the stack and must not pretend the request succeeded. In a library, let the panic escape unless the API promises otherwise."),n(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func lookup(key string) (string, error) {
    if key == "" {
        return "", fmt.Errorf("lookup %q: %w", key, ErrNotFound)
    }
    return "value", nil
}

func main() {
    _, err := lookup("")
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
}`,"The wrapped error prints the context and unwraps to the sentinel. The caller can decide policy without matching the text."),e("At process boundaries, decide who logs. A common rule is: wrap while returning, log once where the error is handled, and never log and return the same error at every layer. If every layer logs, one failure becomes five noisy lines and the real cause is buried. If no layer logs, the process exits silently. A `main` function should log the final error and exit nonzero; an HTTP handler should map it to a response and let the server log the request. Use `log/slog` later for structured context, but keep the ownership rule now."),d(String.raw`package main

import (
    "errors"
    "fmt"
)

func check() error {
    err := errors.New("bad input")
    if err != nil {
        return
    }
    return nil
}

func main() {
    fmt.Println(check())
}`,"compile error: not enough return values. A bare return is only valid when every result is named. The function promises an error but the early path supplies none."),s("Wrapping with %w versus %v","`%w` records the original error in the chain and enables errors.Is/As. `%v` formats the error as text and loses identity. Wrap with `%w` when the caller may need to classify the failure; use `%v` only when the boundary intentionally collapses the cause into an opaque message. Wrapping the same error twice with different context is fine; wrapping it with `%w` and also copying its message into a new sentinel destroys the chain.","note"),t("Which call matches a wrapped sentinel correctly?",["err == ErrNotFound","errors.Is(err, ErrNotFound)",'strings.Contains(err.Error(), "not found")',"err.(*NotFound)"],1,"errors.Is unwraps the chain and compares identity, including custom Is methods."),t("When should you use errors.As?",["To compare two error strings","To extract a typed error with fields","To join two errors","To panic on any error"],1,"errors.As finds a matching type in the error chain so the caller can read structured fields."),t("What is the best rule for logging an error?",["Log it at every layer","Log once where it is handled, and return it with context","Never log it","Convert every error to a panic"],1,"Logging once avoids duplicate noise; wrapping on the way up preserves context for the final handler."),o("Deep Lab \xB7 Wrap, then classify","Return a wrapped `ErrNotFound` from `lookup` and print the error, then print `true` from `errors.Is`.",`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func lookup() error {
    // Return a wrapped ErrNotFound.
    return nil
}

func main() {
    err := lookup()
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
}`,`lookup: not found
true`,["Use fmt.Errorf with %w.","Wrap ErrNotFound so errors.Is can find it."],`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func lookup() error {
    return fmt.Errorf("lookup: %w", ErrNotFound)
}

func main() {
    err := lookup()
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
}`,"Wrapping adds context without losing identity. The caller can print a useful message and still classify the failure programmatically.")],underHood:"An error is an interface value: a type word and a data word. Wrapping creates a small struct holding the message and the original error; errors.Is walks that chain, following Unwrap recursively until it finds a match or the chain ends. `errors.Join` returns an error whose `Unwrap() []error` exposes several causes. A nil error is a nil interface; a typed nil pointer stored in an error interface is not nil, which is why constructor functions should return a literal nil when there is no error.",compare:"Java and Python exceptions unwind automatically and carry a type hierarchy; Rust uses `Result<T, E>` with `?` and no exceptions. Go chooses explicit return values, so every call site can decide policy. The cost is repetitive error handling; the benefit is that failure is part of the function signature and cannot be forgotten by a hidden jump.",retrieval:{prompt:'A service returns `fmt.Errorf("load user: %w", ErrNotFound)`. The HTTP layer must return 404. Explain how to do it and why checking the message is a bug.',answer:'Use `errors.Is(err, ErrNotFound)` in the HTTP layer. It follows the wrapped chain and identifies the sentinel even after context was added. Checking `err.Error() == "not found"` or searching for a substring is a bug because the message is a human-facing string: it can change, it can be localized, and two unrelated errors can share words. Identity belongs in the error chain; policy belongs in the layer that owns the response.',hint:"The chain survives wrapping; text does not carry identity."},drill:["Define a sentinel error and return it from two functions, wrapped with different context.","Define a typed error with a field and extract it with errors.As.","Join two cleanup errors and use errors.Is to find one of them.","Write a handler that maps ErrNotFound to 404 and a validation error to 400 without parsing messages."],agenda:["Minutes 0\u201320: run the typed-error and wrapping examples; name every layer\u2019s responsibility.","Minutes 20\u201345: rewrite a message comparison as errors.Is and prove it still matches wrapped errors.","Minutes 45\u201370: design a small error taxonomy for a user service: validation, not found, conflict, unavailable.","Minutes 70\u201395: solve safe-index and classify its invalid cases.","Minutes 95\u2013120: answer the retrieval prompt and write table tests for the error mapping."],book:"chapters 5.4 and 7.8, plus the errors package documentation",checkpoint:l("Use a sentinel `ErrNotFound`, wrap it with the text `lookup: `, and print whether `errors.Is` finds it.",`package main

import "fmt"

func main() {
    // TODO: Use a sentinel 'ErrNotFound', wrap it with the text 'lookup: ', and print whether 'errors.Is' finds it.
    fmt.Println("TODO: finish the checkpoint")
}`,`lookup: not found
true`,["The wrapping is already correct.","Print the error first, then the boolean."],`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func main() {
    err := fmt.Errorf("lookup: %w", ErrNotFound)
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
}`),problem:"god-safe-index"}),c({id:"god-06-packages",number:6,title:"Packages are design boundaries",summary:"Use exported and unexported identifiers, internal packages, init, and dependency direction to make a codebase understandable one import at a time.",tags:["Packages","API design","Init","Internal","Modules"],objectives:["Design a package API from exported names, invariants, and dependency direction.","Explain package initialization order, import cycles, and the internal rule.","Separate a small main package from testable application packages."],body:[e("A package is the smallest unit of compilation, testing, and API design. Exported identifiers begin with a capital letter and are visible to importers; unexported identifiers are private to the package. That is the entire visibility mechanism, which makes naming unusually important. A package named `store` should expose `Open`, `Close`, `Put`, and `Get` without stuttering: callers write `store.Open`, not `store.StoreOpen`. Keep the public surface small, and let the package name carry the noun."),e("Dependency direction is the architecture. A package should depend on abstractions it owns, not on the transport or storage package that happens to be convenient. The common shape is `cmd/app` \u2192 `internal/app` \u2192 domain packages; `internal/httpapi` and `internal/store` implement interfaces from the domain. If the domain imports the HTTP package, the dependency points outward and every test needs a server. If the HTTP package imports the domain, the domain remains pure and testable. Import cycles are not just a compiler annoyance; they usually reveal a missing package or a misplaced responsibility."),n(String.raw`package main

import "fmt"

type Ledger struct{ balance int }

func NewLedger() *Ledger { return &Ledger{} }

func (l *Ledger) Deposit(n int) {
    if n > 0 {
        l.balance += n
    }
}

func (l *Ledger) Balance() int { return l.balance }

func main() {
    ledger := NewLedger()
    ledger.Deposit(40)
    ledger.Deposit(-10)
    fmt.Println(ledger.Balance())
}`,"Exported NewLedger, Deposit, and Balance form the package API. The balance field stays private so callers cannot bypass the deposit rule."),e("`init` functions run after package-level variables are initialized and before `main`, in dependency order. They are useful for registering encoders or initializing a process-wide table, but they are hard to test and can hide I/O, flag parsing, or network calls. Prefer an explicit `Setup` or constructor called by `main`. A package that parses flags in `init` cannot be imported by a test without side effects. Multiple `init` functions in one package run in source-file order, which is a fragile dependency; do not encode required sequencing in that order."),e("The `internal` directory is enforced by the go command: an import path containing `internal` can only be imported by code rooted at the parent of `internal`. That makes it a real boundary, not a naming convention. `cmd/` holds binaries, `internal/` holds implementation, and a public root package holds the API. A module can also be split into multiple modules when independent release cadence or dependency isolation matters; a workspace (`go.work`) lets several modules be developed together without publishing replacements. Do not split prematurely: a package boundary has a maintenance cost."),n(String.raw`package main

import "fmt"

var state = load()

func load() string {
    fmt.Println("load state")
    return "ready"
}

func init() {
    fmt.Println("init: register")
}

func main() {
    fmt.Println("main:", state)
}`,"Package-level initialization runs first, then init, then main. The output order is part of the program\u2019s behavior, so keep side effects out of initialization when possible."),e("Documentation is part of the package API. A package comment begins `Package store ...` and appears in `go doc`; exported declarations should have comments that explain why and how to use them, not just restate the name. `go doc ./...` is a quick review of the surface you are asking other people to learn. If the doc comment for `Open` needs three paragraphs of warnings, the API is probably carrying too many modes. A small interface, a constructor, and a clear invariant are worth more than a large set of exported fields."),d(String.raw`package main

import "fmt"

func main() {
    fmt.Println("one")
}

func main() {
    fmt.Println("two")
}`,"compile error: main is redeclared. A package can have only one function named main; the entry point is not selected by file or position."),s("Import cycles are design feedback","If package A imports B and B imports A, the compiler rejects the cycle. Do not solve it by moving everything into one package. Find the concept that both packages need and move it into a third package, or invert one dependency with an interface. The cycle often means that a type is trying to be both a domain object and a transport object. Separating those roles usually resolves the cycle and improves tests at the same time.","note"),t("Which identifier is exported?",["store","balance","Open","internal"],2,"An identifier is exported only when its first letter is uppercase. store, balance, and internal are package-private."),t("What does an import cycle usually indicate?",["A missing go.sum entry","A dependency direction or responsibility problem","A build tag conflict","A compiler bug"],1,"The compiler prevents cycles; the design fix is to separate the shared concept or invert a dependency."),t("Why avoid flag parsing in init?",["init runs before flags exist","It creates import side effects that tests cannot control","Flags cannot be parsed twice","init has no access to os.Args"],1,"init side effects run on import, so a test or library consumer cannot opt out. Parse flags in main or an explicit setup function."),o("Deep Lab \xB7 Exported surface","Create a type `ledger` with a private balance, an exported `NewLedger` constructor, and an exported `Balance` method. Print the balance after depositing 12.",`package main

import "fmt"

func main() {
    // TODO: Create a type 'ledger' with a private balance, an exported 'NewLedger' constructor, and an exported 'Balance' method. Print the balance after depositing 12.
    fmt.Println("TODO: finish the lab")
}`,"12",["Call NewLedger, then Deposit(12), then Balance.","The field stays private; the methods are the API."],`package main

import "fmt"

type ledger struct{ balance int }

func NewLedger() *ledger { return &ledger{} }

func (l *ledger) Deposit(n int) { l.balance += n }

func (l *ledger) Balance() int { return l.balance }

func main() {
    l := NewLedger()
    l.Deposit(12)
    fmt.Println(l.Balance())
}`,"A small exported surface is a promise. Keep fields private when they carry an invariant, and make the constructor the only way to create a valid value.")],underHood:"The go command builds an import graph and rejects cycles before compilation. Package initialization is a dependency-ordered traversal: initialized packages first, then their importers, with each package\u2019s variables initialized in declaration order before its init functions. The linker can dead-code-eliminate unreachable functions, but init functions are roots. `internal` is enforced by import path, not filesystem permissions, so a module boundary is a tooling contract rather than a security sandbox.",compare:"Java packages are mostly namespaces with separate visibility modifiers; npm packages are installed artifacts with their own version graph; Rust modules are nested inside a crate and privacy is relative to the module tree. Go packages are both import units and visibility boundaries, with one module graph above them. The small surface is deliberate: fewer exported names means fewer compatibility promises.",retrieval:{prompt:"Your domain package imports the HTTP package so it can return a status code. Explain the dependency problem and two repairs.",answer:"The domain is now coupled to a transport concern: tests need HTTP types, and another transport cannot reuse the domain. Repair one: return domain errors and let the HTTP layer map them to status codes. Repair two: define a small port interface in the domain for the behavior it needs and implement it in the outer layer. Both invert the dependency so the domain stays independent; the first is usually enough for errors, the second for side effects.",hint:"Who owns the policy, and who owns the transport detail?"},drill:["Create a package with one exported constructor and two unexported fields; write a test from outside the package.","Add an `internal` package and try importing it from a sibling outside the allowed parent.","Move flag parsing out of init into main and explain what became testable.","Draw the dependency graph for cmd, httpapi, service, and store; find the direction that keeps domain pure."],agenda:["Minutes 0\u201320: run the initialization example and list the exact output order.","Minutes 20\u201345: design a package surface for a ledger with deposit, withdraw, and balance.","Minutes 45\u201370: create an internal package and prove the import rule with the compiler.","Minutes 70\u201395: solve the qualified-symbol problem and test exported/unexported cases.","Minutes 95\u2013120: answer the retrieval prompt and refactor one import cycle into a port."],book:"chapters 10 and 11, plus the Go modules reference",checkpoint:l("Print `store.Open` and `store.close` on separate lines to show the exported/unexported convention.",`package main

import "fmt"

func main() {
    fmt.Println("store.Open")
}`,`store.Open
store.close`,["Add a second Println.","The lowercase name is intentionally unexported even though it is printed as text."],`package main

import "fmt"

func main() {
    fmt.Println("store.Open")
    fmt.Println("store.close")
}`),problem:"god-qualified-symbol"})];var H=[c({id:"god-07-arrays-slices",number:7,title:"Arrays copy, slices share",summary:"Read a slice as a pointer, length, and capacity; predict append aliasing; and choose arrays, slices, and full slice expressions from ownership rather than habit.",tags:["Arrays","Slices","Append","Capacity","Aliasing"],objectives:["Explain the value semantics of arrays and the header semantics of slices.","Predict when append reuses an array and when it allocates a new one.","Use full slice expressions, copy, and three-index slicing to control ownership."],body:[e("An array has a fixed length that is part of its type. `[3]int` and `[4]int` are different types, and assigning an array copies every element. A slice is a descriptor: a pointer to an underlying array, a length, and a capacity. Assigning a slice copies the descriptor, not the elements, so two slices can share the same backing array. That single distinction explains most slice surprises. If you want independent data, copy; if you want a view, slice; if you want a fixed-size value, use an array."),e("The length is the number of elements you can read and write through the slice. The capacity is the number of elements from the slice\u2019s start to the end of the underlying array. `append` writes into spare capacity if it can, then returns a slice with a larger length. If capacity is exhausted, it allocates a new array, copies the old elements, and returns a slice pointing at the new array. The caller must always use the returned slice: the original header is not modified by append, even when the backing array is reused."),n(String.raw`package main

import "fmt"

func main() {
    a := [3]int{1, 2, 3}
    b := a
    b[0] = 9
    fmt.Println(a, b)

    s := []int{1, 2, 3}
    t := s
    t[0] = 9
    fmt.Println(s, t)
}`,"Arrays are copied on assignment; slices share their backing array. The slice assignment copies only the header."),e("Aliasing becomes visible when two appends share capacity. If `base` has length 2 and capacity 3, `append(base, 3)` writes into the third slot and returns a length-3 slice. A second `append(base, 4)` writes to the same third slot, overwriting the first result. Both returned slices now observe 4. A full slice expression `base[:2:2]` sets the capacity to 2, forcing the next append to allocate. Use it at API boundaries when the caller must not scribble into your spare capacity."),n(String.raw`package main

import "fmt"

func main() {
    base := make([]int, 2, 3)
    base[0], base[1] = 1, 2
    a := append(base, 3)
    b := append(base, 4)
    fmt.Println(a, b)

    c := append(base[:2:2], 5)
    d := append(base[:2:2], 6)
    fmt.Println(c, d)
}`,"The first two appends share the spare slot, so both print [1 2 4]. The full slice expression caps capacity at 2, forcing separate allocations."),e("`copy(dst, src)` copies the minimum length and returns the number copied. It does not allocate and does not resize. `slices.Clone` returns a shallow copy with the same length and capacity at least the length. `slices.Equal` compares element by element. For a nil slice, `len` is 0 and `append` works; a nil slice is a valid empty slice for reading and appending. A nil map is different: reads return the zero value, but writes panic. Know which nil values are usable."),e("Slice growth is an implementation detail, not a contract. Older Go versions roughly doubled capacity for small slices and grew by 25% for large ones; newer versions use a size-class-aware policy. Do not write code that depends on a particular capacity after append. If you need a capacity guarantee, allocate it yourself with `make([]T, 0, n)` or use `slices.Grow`. Preallocating is a performance decision based on a known lower bound, not a semantic requirement."),d(String.raw`package main

import "fmt"

func main() {
    values := [3]int{1, 2, 3}
    fmt.Println(values[3])
}`,"compile error: invalid argument: index 3 out of bounds [0:3]. A constant index into an array is checked at compile time. The same index into a slice is a runtime bounds check because the slice header is not a compile-time constant."),s("The three-index slice","`s[low:high:max]` sets the new length to `high-low` and the new capacity to `max-low`. The `max` bound may not exceed the original capacity. Use it to hand out a view that cannot append into your backing array: `s[:len(s):len(s)]`. It does not prevent writes through existing elements; it only prevents append from claiming spare capacity. Copy if you need isolation from writes too.","note"),t("What does assigning a slice copy?",["Every element","The pointer, length, and capacity header","Only the length","Nothing; slices are references only"],1,"The elements live in the backing array. Assignment copies the descriptor, so both slices share the array."),t("When does append allocate a new backing array?",["Always","When the slice is nil","When the new length exceeds capacity","When the element type is a struct"],2,"Append reuses spare capacity until the new length would exceed it; then it grows and copies."),t("What does `s[:2:2]` change compared with `s[:2]`?",["The length","The capacity","The element values","The pointer to the first element"],1,"Both have length 2; the three-index form caps capacity at 2, preventing append from using the rest of the array."),o("Deep Lab \xB7 Delete without leaking capacity","Remove the element at index 1 from `[]int{1, 2, 3, 4}` and print the result.",`package main

import "fmt"

func main() {
    values := []int{1, 2, 3, 4}
    // Remove index 1, preserving order.
    fmt.Println(values)
}`,"[1 3 4]",["Use append(values[:1], values[2:]...).","The result should have length 3 and preserve order."],`package main

import "fmt"

func main() {
    values := []int{1, 2, 3, 4}
    values = append(values[:1], values[2:]...)
    fmt.Println(values)
}`,"Deleting by append shifts the tail left and reuses the backing array. If the removed element is a pointer, clear it first so the array does not retain the object.")],underHood:"A slice header is three machine words: data pointer, length, and capacity. Passing a slice by value copies those words, which is why mutations are visible but appends are not. `make([]T, 0, n)` allocates an array of at least n elements. The runtime grows slices using size classes; `slices.Grow` can request capacity explicitly. A nil slice has a nil data pointer and zero length and capacity; it is not the same as an empty but allocated slice when comparing with reflect.DeepEqual, though `len` and `range` treat both as empty.",compare:"Rust\u2019s `Vec<T>` owns its buffer and moves on assignment; a slice is a borrowed view with a lifetime. Java arrays are reference types with a fixed length; copying requires clone or arraycopy. Go\u2019s slice is a small value that can alias without a lifetime annotation, which is flexible but shifts the ownership reasoning to the programmer. Arrays are the value-typed building block; slices are the ergonomic view.",retrieval:{prompt:"Two functions receive the same slice. One appends and returns the new slice; the other appends but ignores the return. Explain what each caller observes and how a full slice expression changes the outcome.",answer:"A slice header is passed by value. The function that appends reuses spare capacity if possible, so the element write may be visible through the original header, but the original length does not change. If the function ignores the returned slice, the caller keeps the old length and cannot see the appended element, even though the backing array may contain it. If capacity is exhausted, append allocates a new array and the caller sees nothing. A full slice expression at the boundary caps capacity, forcing append to allocate and preventing writes into the caller\u2019s spare slots.",hint:"Separate the header from the backing array, and ask what length the caller still has."},drill:["Assign an array to another variable, mutate one, and print both.","Append to a slice with spare capacity twice and print both returned slices.","Repeat with `s[:len(s):len(s)]` and compare the outputs.","Use copy to clone a slice, mutate the clone, and prove the original is unchanged."],agenda:["Minutes 0\u201320: run the array/slice example and draw the headers and backing array.","Minutes 20\u201345: reproduce the append aliasing example; predict before running.","Minutes 45\u201370: use a full slice expression at a function boundary and explain the allocation.","Minutes 70\u201395: solve the compact-zeros problem in place and state its capacity policy.","Minutes 95\u2013120: answer the retrieval prompt and write a test that catches aliasing."],book:"chapters 4.1\u20134.2, plus the slices package documentation",checkpoint:l("Create a slice with length 2 and capacity 5, append one value, and print `len` and `cap`.",`package main

import "fmt"

func main() {
    // TODO: Create a slice with length 2 and capacity 5, append one value, and print 'len' and 'cap'.
    fmt.Println("TODO: finish the checkpoint")
}`,"3 5",["The initial length is 2; append adds one.","Capacity does not change because the spare capacity was sufficient."],`package main

import "fmt"

func main() {
    values := make([]int, 2, 5)
    values = append(values, 7)
    fmt.Println(len(values), cap(values))
}`),problem:"god-compact-zeros"}),c({id:"god-08-maps",number:8,title:"Maps: lookup, presence, and the cost of randomness",summary:"Use the comma-ok idiom, distinguish nil from empty maps, sort keys when order matters, and reason about hashing, buckets, and iteration order.",tags:["Maps","Hashing","Comma-ok","Iteration","Nil"],objectives:["Use maps for lookup and counting while preserving the difference between zero and absent.","Explain nil map behavior and when to allocate.","Produce deterministic output from inherently unordered iteration."],body:[e("A map is a hash table from comparable keys to values. The zero value is nil. Reading from a nil map is valid and returns the value type\u2019s zero value. Writing to a nil map panics. That asymmetry is deliberate: reads have a natural empty answer, writes do not. Use `make(map[K]V)` or a composite literal before inserting. A nil map can still be ranged over and has length zero, so a nil map is a valid empty input in many APIs."),e("The comma-ok form distinguishes absence from a stored zero value: `value, ok := m[key]`. Without `ok`, a missing key and a key mapped to the zero value look the same. That is fine for counting (`counts[word]++` starts at zero) but wrong when zero is meaningful, such as a configured timeout of 0. `delete` removes a key; deleting a missing key is a no-op. The `len` builtin returns the number of live keys, not the number of buckets."),n(String.raw`package main

import "fmt"

func main() {
    counts := map[string]int{"go": 2}
    counts["rust"]++
    value, ok := counts["go"]
    fmt.Println(value, ok)
    delete(counts, "rust")
    _, ok = counts["rust"]
    fmt.Println(len(counts), ok)
}`,"The missing \u201Crust\u201D key starts at zero for ++, then delete removes it. The second lookup reports absence with ok=false."),e("Map iteration order is intentionally unspecified and can differ between iterations. This is not a bug; it prevents programs from depending on hash-table layout and makes the randomness explicit. When output must be stable, collect the keys, sort them, and range over the keys. `slices.Sort` works for ordered key types; for custom keys, provide a comparison. If you need insertion order, a map is the wrong data structure: keep a slice of keys alongside it or use an ordered structure."),n(String.raw`package main

import (
    "fmt"
    "slices"
)

func main() {
    ages := map[string]int{"ada": 36, "grace": 85, "alan": 41}
    keys := make([]string, 0, len(ages))
    for key := range ages {
        keys = append(keys, key)
    }
    slices.Sort(keys)
    for _, key := range keys {
        fmt.Println(key, ages[key])
    }
}`,"The map has no stable order. Sorting the collected keys makes the output deterministic without changing the map."),e("Map keys must be comparable with `==`: booleans, numbers, strings, pointers, channels, interfaces, and structs or arrays whose elements are comparable. Slices, maps, and functions cannot be keys. A struct key is compared field by field, so a struct containing a slice cannot be a key. For composite keys, consider a string encoding or a nested map, but measure before optimizing: a string key allocates, while a struct key may be larger to hash. The choice is a data-shape decision, not a micro-optimization."),e("Concurrent writes to a map are a data race and can crash the process; concurrent reads are safe only if no goroutine writes. Go does not lock maps for you. Use a mutex around all access, a `sync.Map` only for specific read-mostly workloads, or partition the map by goroutine and merge results. We will return to this in the concurrency stage. For now, treat a map as single-owner unless you have added explicit synchronization."),d(String.raw`package main

import "fmt"

func main() {
    counts := map[string]int{}
    counts[1] = 1
    fmt.Println(counts)
}`,"compile error: cannot use 1 (untyped int constant) as string value in map index. A map key has one static type. Inserting into a nil map is a separate, runtime-only panic: reads are safe, writes need an allocation."),s("Preallocate when the size is known","`make(map[K]V, n)` gives the runtime a size hint and can reduce rehashing. It does not cap the map; it can still grow. The hint is most useful when loading thousands of rows from a query or file. For small maps, the hint is noise. More important than the hint is avoiding repeated allocation in a hot loop: create the map once outside the loop and clear it with `clear(m)` when reusing it.","note"),t("What happens when you read a missing key from a map?",["It panics","It returns the value type\u2019s zero value","It returns nil","It inserts the key"],1,"A missing read returns the zero value; use comma-ok to tell absence from a stored zero."),t("Why is map iteration order random?",["To make sorting faster","To prevent dependence on internal hash layout","Because Go uses a linked list","Because keys are pointers"],1,"The runtime randomizes iteration to make the lack of ordering explicit and to discourage fragile code."),t("Which type cannot be a map key?",["A struct of two ints","A string","A slice of ints","A pointer"],2,"Keys must be comparable with ==. Slices are not comparable (except to nil), so they cannot be map keys."),o("Deep Lab \xB7 Count words deterministically",'Count the words in `[]string{"go", "rust", "go"}` and print `go 2` then `rust 1` in sorted key order.',`package main

import "fmt"

func main() {
    // TODO: Count the words in '[]string{"go", "rust", "go"}' and print 'go 2' then 'rust 1' in sorted key order.
    fmt.Println("TODO: finish the lab")
}`,`go 2
rust 1`,["Increment counts for each word.","Collect keys, slices.Sort them, then print key and count."],`package main

import (
    "fmt"
    "slices"
)

func main() {
    words := []string{"go", "rust", "go"}
    counts := map[string]int{}
    for _, word := range words {
        counts[word]++
    }
    keys := make([]string, 0, len(counts))
    for key := range counts {
        keys = append(keys, key)
    }
    slices.Sort(keys)
    for _, key := range keys {
        fmt.Println(key, counts[key])
    }
}`,"The count is inherently unordered, but the report is not. Sorting the keys separates the data structure from the presentation contract.")],underHood:"A Go map is a bucket array with a random hash seed. Each bucket holds several key/value slots and overflow buckets. The runtime grows the table when the load factor is too high, rehashing entries incrementally. Iteration starts at a random bucket and offset, which is why order differs even without mutations. Small maps may use a specialized Swiss-table representation in recent Go versions; the language contract is the same. Map assignment is not addressable: you cannot take the address of `m[k]`, because a growth can move the entry.",compare:"Python dicts preserve insertion order and are used as general records; JavaScript objects have string keys and separate Map types; Rust\u2019s HashMap is generic over a hasher and does not preserve order. Go maps are deliberately unordered and use a runtime-selected hash, trading predictable iteration for resistance to hash-flooding and simpler semantics.",retrieval:{prompt:"You need to distinguish \u201Ctimeout unset\u201D from \u201Ctimeout set to zero.\u201D Show the data shape and the lookup you would write, and explain why a plain map lookup fails.",answer:'Use `map[string]time.Duration` plus the comma-ok form: `timeout, ok := config["timeout"]`; if !ok, no timeout was configured, even if the value is zero. A plain lookup returns 0 both for an absent key and for a key explicitly set to 0, so the two states collapse. If zero is a meaningful configured value, the presence bit must be stored separately, either through comma-ok at read time or an explicit `*time.Duration`/optional struct.',hint:"A zero value and an absent key are not the same fact."},drill:["Write a word count and print one entry with comma-ok, then a missing entry.","Delete a key and show that a second delete is safe.","Collect map keys, sort them, and print a stable report.","Build a struct key and try a slice key to see the compiler\u2019s rule."],agenda:["Minutes 0\u201320: run the comma-ok example and explain each printed value.","Minutes 20\u201345: reproduce nil-map read versus write behavior.","Minutes 45\u201370: sort map keys and compare two runs to see the raw order differ.","Minutes 70\u201395: solve first-unique with a map and one pass, then test duplicates.","Minutes 95\u2013120: answer the retrieval prompt and write a concurrent-access hazard note."],book:"chapter 4.3, plus the maps package documentation",checkpoint:l('Look up `"go"` in an empty map and print the value and `ok` as `0 false`.',`package main

import "fmt"

func main() {
    // TODO: Look up '"go"' in an empty map and print the value and 'ok' as '0 false'.
    fmt.Println("TODO: finish the checkpoint")
}`,"0 false",["The map is empty, so the value is the int zero value.","Print value and ok with fmt.Println."],`package main

import "fmt"

func main() {
    counts := map[string]int{}
    value, ok := counts["go"]
    fmt.Println(value, ok)
}`),problem:"god-first-unique"}),c({id:"god-09-strings",number:9,title:"Strings, runes, and builders",summary:"Treat strings as immutable UTF-8 bytes, use the strings and unicode packages for intent, and build text without quadratic concatenation.",tags:["Strings","UTF-8","Runes","Builders","Unicode"],objectives:["Choose between byte operations, rune operations, and grapheme-aware reasoning.","Use strings.Builder, strings.Cut, and the strings package instead of hand-written parsing.","Recognize invalid UTF-8 and avoid slicing through a rune boundary."],body:[e("A Go string is an immutable sequence of bytes, usually UTF-8. It has a pointer and a length, and it can contain arbitrary bytes, including invalid UTF-8. That flexibility is useful for protocols and dangerous for text. `len(s)` is bytes, `s[i]` is a byte, and slicing works on byte offsets. `for range` decodes UTF-8 and yields rune boundaries, but it does not normalize or segment grapheme clusters. Decide which layer you mean: bytes for storage and protocols, code points for character-level rules, grapheme clusters for user-perceived text."),e("The `strings` package is the first place to look: `Contains`, `HasPrefix`, `Cut`, `Split`, `Fields`, `ReplaceAll`, `TrimSpace`, `EqualFold`. `strings.Cut` is often clearer and faster than `SplitN` when you need the part before and after a separator. `strings.Fields` splits on Unicode whitespace and drops empty fields. `strings.TrimSpace` removes leading and trailing whitespace. These functions encode intent and handle edge cases that hand-rolled index loops often miss."),n(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    line := "key = value"
    before, after, found := strings.Cut(line, "=")
    fmt.Printf("%q %q %t\n", strings.TrimSpace(before), strings.TrimSpace(after), found)

    words := strings.Fields("  go   makes   text  ")
    fmt.Println(len(words), words[1])
}`,"Cut returns the text on both sides and a found flag. Fields collapses runs of whitespace and drops leading and trailing space."),e("Concatenating with `+` in a loop creates a new string each time and copies the accumulated bytes, which is quadratic in the total length. `strings.Builder` appends into a byte buffer and converts to a string once. It is not safe for concurrent use; a builder is a single-writer tool. `bytes.Buffer` is the analogous type for byte-oriented I/O and implements io.Reader and io.Writer. For a fixed set of parts, `strings.Join` is simpler and allocates once. Measure before optimizing, but recognize the quadratic shape by sight."),n(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    var b strings.Builder
    for i := 0; i < 3; i++ {
        fmt.Fprintf(&b, "item-%d;", i)
    }
    fmt.Println(b.String())
    fmt.Println(strings.ReplaceAll("go go", "go", "rust"))
}`,"The builder accumulates into one buffer. ReplaceAll returns a new string; the original is unchanged because strings are immutable."),e('Unicode is more than runes. A rune is a code point; a user-perceived character may be a grapheme cluster made of a base rune plus combining marks, variation selectors, or zero-width joiners. `len([]rune(s))` counts code points, not graphemes. Case conversion can change length and meaning: `strings.ToUpper("\xDF")` keeps the single rune because Go applies simple one-to-one case mapping, while full case conversion would expand it to `SS`. Locale-sensitive casing is also not the same as Unicode default casing. For identifiers and protocol tokens, stick to ASCII and validate. For display text, use a library that implements Unicode segmentation rather than inventing one.'),e('Invalid UTF-8 is representable. Decoding with `range` substitutes U+FFFD for each invalid byte, while `utf8.ValidString` lets you reject it up front. JSON encoding replaces invalid bytes with the replacement character, which can silently change data. If a protocol promises UTF-8, validate at the boundary: `if !utf8.ValidString(s) { return fmt.Errorf("invalid UTF-8") }`. Do not slice a string at an arbitrary byte offset and assume the result is valid; use rune boundaries or operate on `[]rune`.'),n(String.raw`package main

import (
    "fmt"
    "unicode/utf8"
)

func main() {
    text := "é"
    broken := text[:1]
    fmt.Println(utf8.ValidString(broken))
}`,"This prints false: the first byte of a two-byte rune is not a valid UTF-8 string on its own. Slicing at a byte boundary split the encoding."),d(String.raw`package main

func main() {
    text := "é"
    text[0] = 'e'
}`,"compile error: cannot assign to text[0] (neither addressable nor a map index expression). Strings are immutable; use a new string or a byte slice to change text."),s("Builder reuse and copying","A `strings.Builder` must not be copied after first use; copying the struct copies the buffer pointer and internal state. Pass `*strings.Builder`, not the value. Call `Reset` to reuse it, and `Grow(n)` when you know the final size. `String()` returns a view of the builder\u2019s buffer in current Go implementations; do not mutate the builder after retaining that string if you need the value to remain stable. Treat the returned string as immutable, as the language requires.","warn"),t('What does `len("\xE9")` return?',["1","2","3","It depends on the locale"],1,"\xE9 is encoded as two UTF-8 bytes. len counts bytes, not characters."),t("Why is repeated string concatenation in a loop expensive?",["Strings are immutable, so each + copies the accumulated text","The compiler cannot allocate strings","It always triggers a garbage collection","It changes the string encoding"],0,"Each concatenation creates a new string and copies the previous content, leading to quadratic copying."),t("When is strings.Builder the right tool?",["When multiple goroutines append concurrently","When building a string in one goroutine from many pieces","When you need a mutable string indexed by rune","When you need to compare strings"],1,"Builder is a single-writer accumulation buffer. Concurrent writes need synchronization."),o("Deep Lab \xB7 Reverse by rune",'Reverse the string `"g\xF6"` by runes and print `\xF6g`.',`package main

import "fmt"

func main() {
    text := "g\xF6"
    runes := []rune(text)
    // Reverse runes in place and print.
    fmt.Println(string(runes))
}`,"\xF6g",["Swap runes from both ends until the indexes meet.","Convert back to string only after reversing."],`package main

import "fmt"

func main() {
    text := "g\xF6"
    runes := []rune(text)
    for i, j := 0, len(runes)-1; i < j; i, j = i+1, j-1 {
        runes[i], runes[j] = runes[j], runes[i]
    }
    fmt.Println(string(runes))
}`,"Converting to []rune gives code-point elements, so the reversal does not split a multi-byte encoding. Grapheme clusters would need a segmentation library.")],underHood:"A string header is a data pointer and a length; strings are immutable, so substrings can share the original backing bytes. That means a small substring can keep a large buffer alive. `strings.Clone` makes a copy when retention matters. `strings.Builder` uses a byte slice with a copy check to prevent accidental copying; `String()` can avoid an allocation by viewing the buffer. UTF-8 uses one to four bytes per code point; invalid sequences are detected during decoding, not at string creation.",compare:"Java strings are UTF-16 and immutable; Python 3 strings are sequences of code points with an internal representation that can use one, two, or four bytes; Rust strings are UTF-8 and expose bytes and chars separately, with grapheme handling in a crate. Go chooses UTF-8 bytes with explicit rune iteration. The model is simple, but it makes byte-versus-code-point bugs a normal part of review.",retrieval:{prompt:"A user reports that truncating a title to 20 \u201Ccharacters\u201D sometimes produces garbled output. Explain the likely bug and a safe truncation policy.",answer:"The code probably slices the string at 20 bytes. A multi-byte rune can be split, producing invalid UTF-8. A safe policy is to iterate runes, count code points, and stop at the boundary; if the requirement is user-perceived characters, use grapheme segmentation instead. Also decide whether to add an ellipsis and whether the limit counts the ellipsis. Validate the result with utf8.ValidString in tests.",hint:"Byte index versus rune boundary versus grapheme cluster."},drill:["Print the bytes and runes of a string containing an accented letter.","Use Cut to split a key-value line and TrimSpace both halves.","Build a comma-separated list with strings.Builder and with strings.Join; compare allocations.","Slice a multi-byte string at every byte offset and report which results are valid UTF-8."],agenda:["Minutes 0\u201320: run the Cut/Fields example; inspect the bytes of the output.","Minutes 20\u201345: build a string in a loop with + and with Builder; reason about the copy counts.","Minutes 45\u201370: explore rune boundaries and invalid UTF-8 with utf8.ValidString.","Minutes 70\u201395: solve rune-length and test ASCII, accented, and emoji inputs.","Minutes 95\u2013120: answer the retrieval prompt and write a truncation helper with boundary tests."],book:"chapter 3.5, plus the strings, unicode/utf8, and bytes package documentation",checkpoint:l('Use strings.Fields on `"  go   deep  "` and print the number of fields.',`package main

import "fmt"

func main() {
    // TODO: Use strings.Fields on '" go deep "' and print the number of fields.
    fmt.Println("TODO: finish the checkpoint")
}`,"2",["Fields splits on runs of whitespace.","The empty leading and trailing spaces do not create fields."],`package main

import (
    "fmt"
    "strings"
)

func main() {
    fields := strings.Fields("  go   deep  ")
    fmt.Println(len(fields))
}`),problem:"god-rune-length"}),c({id:"god-10-structs",number:10,title:"Structs, methods, and the value boundary",summary:"Design structs around invariants, choose value or pointer receivers deliberately, use embedding for composition, and keep zero values useful.",tags:["Structs","Methods","Embedding","Receivers","Layout"],objectives:["Design a struct with a constructor, private fields, and a valid zero value.","Choose value or pointer receivers from mutation, copying cost, and method sets.","Use embedding to compose behavior without pretending it is inheritance."],body:[e("A struct groups fields into one value. Field order affects memory layout and padding, but the public API should be designed around meaning, not byte offsets. Keep fields private when they carry invariants: a `balance` that must never go negative, a `state` that must follow a transition table, a `mutex` that must not be copied. Exported fields are promises that callers can set any value at any time. A constructor can validate inputs and return a typed error; it cannot stop a caller from mutating an exported field later."),e("Methods are functions with a receiver. A value receiver receives a copy; a pointer receiver receives the address and can mutate the original. The choice is not only about mutation. A pointer receiver avoids copying a large struct; a value receiver makes the method safe on a value that should not change. The method set of `T` includes value-receiver methods; the method set of `*T` includes both. That difference determines whether `T` or `*T` satisfies an interface. Be consistent within a type: if one method needs a pointer receiver, use pointers for the rest unless there is a strong reason not to."),n(String.raw`package main

import "fmt"

type Counter struct{ n int }

func (c Counter) Peek() int { return c.n }

func (c *Counter) Add(n int) { c.n += n }

func main() {
    c := Counter{}
    c.Add(3)
    copyOfC := c
    copyOfC.Add(4)
    fmt.Println(c.Peek(), copyOfC.Peek())
}`,"Add mutates through the pointer. Copying the struct copies n, so the second Add changes only the copy."),e("Embedding promotes fields and methods: `type User struct { Base; Name string }` lets callers write `u.ID` and call `u.Describe()` if Base provides it. This is composition, not inheritance. The outer type does not become a subtype, and an embedded pointer can be nil. Embedding is useful for small, cohesive behavior: a `sync.Mutex`, a `Base` with audit fields, a `Validator`. It becomes harmful when it exposes a large API by accident or creates ambiguous method names. Prefer a named field when the relationship is \u201Chas a\u201D rather than \u201Cis a.\u201D"),n(String.raw`package main

import "fmt"

type Base struct{ ID int }

func (b Base) Describe() string { return fmt.Sprintf("id=%d", b.ID) }

type User struct {
    Base
    Name string
}

func main() {
    u := User{Base: Base{ID: 7}, Name: "ada"}
    fmt.Println(u.ID, u.Name, u.Describe())
}`,"The ID field and Describe method are promoted through embedding. User is not a subtype of Base; it contains one."),e("Struct comparability follows its fields. A struct is comparable with `==` only if every field is comparable; slices, maps, and functions make it non-comparable. That matters for map keys, switch cases, and tests. `reflect.DeepEqual` compares contents but has different semantics for nil versus empty slices and can be slow. Prefer explicit field comparisons or a generated equality function for important types. A struct containing a mutex must not be copied after use; `go vet` can catch some copies, but the design should make the constraint obvious."),e("Zero values and constructors are a pair. If the zero value is valid, document it and test it. If it is not, make the zero value fail loudly or keep the type unexported and provide a constructor. A `bytes.Buffer` zero value is ready; a `http.Server` zero value has useful defaults; a `sql.DB` zero value is not usable and must come from `sql.Open`. There is no single rule, but there must be a deliberate answer. \u201CCall New\u201D in a comment is weaker than a type that cannot be constructed wrongly."),d(String.raw`package main

import "fmt"

type Point struct {
    X int
    Y int
}

func main() {
    p := Point{X: 1, X: 2}
    fmt.Println(p)
}`,"compile error: duplicate field name X in struct literal. Each field can be set at most once in a composite literal."),s("Do not copy a struct with a mutex","`sync.Mutex` must not be copied after first use. If a struct embeds or contains a mutex, pass it by pointer and keep it behind a constructor. `go vet` reports some copies, but it cannot see every path. The same rule applies to `sync.WaitGroup`, `strings.Builder`, and any type with a `noCopy` marker. A copied lock does not protect the original data.","warn"),t("What does a value receiver receive?",["A pointer to the original","A copy of the value","A reference counted handle","The zero value"],1,"A value receiver operates on a copy. Mutations are not visible to the caller unless a field is itself a reference type."),t("What is embedding in Go?",["Inheritance with virtual dispatch","Composition that promotes fields and methods","A way to import packages","A compiler optimization"],1,"Embedding places a value inside a struct and promotes its API; it does not create a subtype relationship."),t("When is a struct not comparable with ==?",["When it has a string field","When it has a slice field","When it has an int field","When it has a pointer field"],1,"Comparable fields make a struct comparable. Slices, maps, and functions are not comparable, so a struct containing one is not comparable."),o("Deep Lab \xB7 Value versus pointer","Create a Counter, add 2 through a pointer receiver, copy it, add 3 to the copy, and print both counts as `2 5`.",`package main

import "fmt"

func main() {
    // TODO: Create a Counter, add 2 through a pointer receiver, copy it, add 3 to the copy, and print both counts as '2 5'.
    fmt.Println("TODO: finish the lab")
}`,"2 5",["Call Add(2) on the original.","Assign the struct to a new variable, then call Add(3) on the copy."],`package main

import "fmt"

type Counter struct{ n int }

func (c *Counter) Add(n int) { c.n += n }

func (c Counter) Value() int { return c.n }

func main() {
    c := Counter{}
    c.Add(2)
    copyOfC := c
    copyOfC.Add(3)
    fmt.Println(c.Value(), copyOfC.Value())
}`,"The copy has its own n. Pointer receivers mutate the value they point at; value receivers and struct assignment copy the fields.")],underHood:"Fields are laid out in declaration order with alignment padding. Reordering fields can shrink a struct, but do it only with measurement and a comment; exported field order can affect composite literals without field names and reflection-based encoders. A method call on a value receiver copies the receiver; the compiler may optimize the copy away if it can prove no mutation escapes. The method set rule is a compile-time interface-satisfaction rule, not a runtime dispatch detail.",compare:"Java classes combine state and behavior with inheritance and reference semantics; Rust structs are separate from impl blocks and ownership is explicit; Python objects are dictionaries with dynamic attributes. Go structs are value types with methods and composition by embedding. The absence of inheritance is a feature: behavior is assembled from small pieces and interfaces, not inherited from a fragile base class.",retrieval:{prompt:"A type has one method with a pointer receiver. Explain why a value of that type does not satisfy an interface requiring that method, and give two repairs.",answer:"The method set of T contains only value-receiver methods. A pointer-receiver method belongs to *T, so T does not implement the interface. Repair one: pass *T instead of T to the interface. Repair two: change the receiver to a value receiver if mutation is not required. A third possibility is to change the interface to require *T, but that spreads pointer semantics to every implementation; choose based on whether the method mutates.",hint:"Method sets are tied to the receiver form."},drill:["Write a struct with a constructor that rejects an empty name.","Add one value and one pointer method; inspect the method set with a compile-time interface assertion.","Embed a small struct and show method promotion; then use a named field and compare readability.","Print unsafe.Sizeof for two field orders and explain the padding."],agenda:["Minutes 0\u201320: run the receiver example; draw the original and the copy.","Minutes 20\u201345: design a validated struct with private fields and a constructor.","Minutes 45\u201370: embed a type, call a promoted method, and explain why it is not inheritance.","Minutes 70\u201395: solve rect-area and test zero, negative, and large dimensions.","Minutes 95\u2013120: answer the retrieval prompt and inspect one struct\u2019s method set with go doc."],book:"chapters 4.4 and 6.1\u20136.3, plus the struct layout discussion in the spec",checkpoint:l("Create `Counter{n: 4}` and call a pointer method `Add(1)`; print the new value.",`package main

import "fmt"

func main() {
    // TODO: Create 'Counter{n: 4}' and call a pointer method 'Add(1)'; print the new value.
    fmt.Println("TODO: finish the checkpoint")
}`,"5",["Add mutates through the pointer receiver.","The field n is accessible inside package main."],`package main

import "fmt"

type Counter struct{ n int }

func (c *Counter) Add(n int) { c.n += n }

func main() {
    c := Counter{n: 4}
    c.Add(1)
    fmt.Println(c.n)
}`),problem:"god-rect-area"}),c({id:"god-11-interfaces",number:11,title:"Interfaces are small contracts",summary:"Define interfaces at the consumer, satisfy them implicitly, handle typed nil correctly, and keep dynamic dispatch from becoming a hidden dependency.",tags:["Interfaces","Methods","Dynamic dispatch","Nil","API design"],objectives:["Write a small interface from the behavior a caller needs.","Explain implicit satisfaction and the method-set rules for T and *T.","Diagnose typed-nil interface bugs and interface pollution."],body:[e("An interface is a set of method signatures. Any type that has those methods satisfies it; there is no `implements` declaration. This is structural typing, and it is most useful when the interface is small. The standard library\u2019s `io.Reader`, `io.Writer`, `fmt.Stringer`, and `error` are one or two methods each. A large interface is hard to implement, hard to fake in tests, and hard to evolve. Define the interface where it is consumed, not where it is implemented, so the consumer asks only for what it uses."),e("The method set rule matters. A value of type `T` has the methods declared with a value receiver. A value of type `*T` has both value and pointer receiver methods. If a method mutates, use a pointer receiver and pass `*T` to the interface. If a method only reads, a value receiver lets both `T` and `*T` satisfy the interface. Interface satisfaction is checked at compile time; the dynamic type is stored in the interface value at run time. A nil interface is not the same as an interface holding a nil pointer."),n(String.raw`package main

import "fmt"

type Shape interface{ Area() int }

type Rect struct{ W, H int }
func (r Rect) Area() int { return r.W * r.H }

type Square struct{ Side int }
func (s Square) Area() int { return s.Side * s.Side }

func total(shapes ...Shape) int {
    sum := 0
    for _, shape := range shapes {
        sum += shape.Area()
    }
    return sum
}

func main() {
    fmt.Println(total(Rect{2, 3}, Square{4}))
}`,"Rect and Square satisfy Shape implicitly. The total function depends only on Area, not on either concrete type."),e("A type assertion `v, ok := i.(T)` extracts a concrete type. A type switch `switch v := i.(type)` selects among several. Use comma-ok when a failed assertion is expected; a one-result assertion panics on failure. Assertions are appropriate at a boundary where you deliberately need a concrete capability, such as checking for `io.Closer` before closing. They are a smell when they appear in the middle of domain logic: that usually means the interface is too broad or the caller should have received the concrete type."),n(String.raw`package main

import "fmt"

type Shape interface{ Area() int }
type Rect struct{ W, H int }
func (r Rect) Area() int { return r.W * r.H }

func main() {
    var s Shape
    fmt.Println(s == nil)

    var r *Rect
    s = r
    fmt.Println(s == nil)
}`,"The first interface is nil. The second holds a typed nil *Rect, so the interface itself is not nil even though the pointer is."),e("The typed-nil trap is common in constructors: a function returns `*T` and an error, the caller assigns the pointer to an interface, and the interface becomes non-nil even when the pointer is nil. The method call may then panic on a nil receiver, or a check `if err != nil` may behave unexpectedly. Return a literal `nil` interface when there is no value, or return a concrete type and let the caller decide. Do not wrap a nil pointer in an interface and expect it to compare equal to nil."),e("Interfaces have a runtime cost: an interface value carries a type descriptor and a data pointer, and a dynamic call goes through an itab. That cost is usually small compared with the design benefit, but an interface in a tight numeric loop can matter. More importantly, interfaces hide concrete behavior from the compiler and the reader. Use them at boundaries where multiple implementations or test doubles are real, not as a default for every type. \u201CAccept interfaces, return structs\u201D is a useful default because it keeps the concrete API visible to callers."),d(String.raw`package main

import "fmt"

type Incrementer interface{ Inc() }

type Counter struct{ n int }

func (c *Counter) Inc() { c.n++ }

func main() {
    var i Incrementer = Counter{}
    fmt.Println(i)
}`,"compile error: Counter does not implement Incrementer (method Inc has pointer receiver). The method belongs to *Counter, not Counter."),s("Keep interfaces consumer-owned","If package `httpapi` needs to fetch a user, define `type userGetter interface { GetUser(id int) (User, error) }` in `httpapi`, not in the storage package. The storage package returns a concrete `*Store`; `httpapi` accepts the small interface it needs. This keeps the dependency arrow pointing inward and makes the handler testable with a tiny fake. A producer-owned interface forces every consumer to accept the producer\u2019s full surface.","note"),t("How does a type satisfy an interface?",["By declaring implements","By having all the methods in the interface","By embedding the interface","By registering with the runtime"],1,"Satisfaction is implicit and structural: the method set must contain every method in the interface."),t("What is the value of an interface holding a nil *T?",["nil","A non-nil interface with a nil dynamic value","A compile error","The zero value of T"],1,"The interface has a dynamic type (*T) and a nil data pointer, so the interface itself is not nil."),t("Where should an interface usually be defined?",["In the package that implements it","In the package that consumes it","In a global types package","In main"],1,"Consumer-owned interfaces ask only for the behavior the consumer needs and keep dependencies pointed inward."),o("Deep Lab \xB7 Two shapes, one contract","Define a Shape interface with Area() int, implement it for a 2\xD73 Rect and a 4\xD74 Square, and print the total area.",`package main

import "fmt"

func main() {
    // TODO: Define a Shape interface with Area() int, implement it for a 2\xD73 Rect and a 4\xD74 Square, and print the total area.
    fmt.Println("TODO: finish the lab")
}`,"22",["Give Square an Area method with a value receiver.","Sum the two areas and print the integer."],`package main

import "fmt"

type Shape interface{ Area() int }

type Rect struct{ W, H int }

func (r Rect) Area() int { return r.W * r.H }

type Square struct{ Side int }

func (s Square) Area() int { return s.Side * s.Side }

func main() {
    shapes := []Shape{Rect{2, 3}, Square{4}}
    total := 0
    for _, shape := range shapes {
        total += shape.Area()
    }
    fmt.Println(total)
}`,"The slice of Shape holds two different concrete types. The loop calls the same method through the interface, and each dynamic type supplies its own implementation.")],underHood:"An interface value is two words: a pointer to type metadata (including the itab for non-empty interfaces) and a data pointer. An empty interface (`any`) holds only a type pointer and data pointer. A dynamic call looks up the method in the itab and jumps; the compiler can devirtualize some calls when the concrete type is provable. Converting a concrete value to an interface may allocate if the value does not fit in a word. A nil interface has both words nil; a typed nil has a type word and a nil data word.",compare:"Java requires an explicit `implements` clause and supports default methods; Rust traits are implemented explicitly and can have associated types and generics; Python relies on duck typing at run time. Go\u2019s implicit interfaces are checked at compile time and keep implementations decoupled from consumers, but the method set must match exactly and the interface\u2019s runtime representation is invisible in the source.",retrieval:{prompt:"A function returns `*Store, error`. The caller assigns the result to a `StoreReader` interface and checks `if reader == nil`. Explain why the check can fail and how to fix the API.",answer:"If the function returns a nil *Store and a nil error, assigning that nil pointer to the interface produces a non-nil interface with a dynamic type of *Store and a nil data pointer. The check `reader == nil` is false. Fix the API by returning a nil interface when there is no store, or by returning the concrete pointer and letting the caller check that pointer before converting. Never encode absence as a typed nil inside an interface.",hint:"The interface has a type word even when the data word is nil."},drill:["Define a one-method interface and implement it for two types.","Use a type switch to print the dynamic type of several interface values.","Create a typed nil, assign it to an interface, and print the comparison result.","Move an interface from the producer package to the consumer and shrink its method set."],agenda:["Minutes 0\u201320: run the Shape example; identify the dynamic type at each call.","Minutes 20\u201345: reproduce the typed-nil behavior and write a safe constructor.","Minutes 45\u201370: build a consumer-owned interface for a handler and a fake.","Minutes 70\u201395: solve shape-area and test both concrete types through the interface.","Minutes 95\u2013120: answer the retrieval prompt and review one interface for unnecessary methods."],book:"chapters 6.1\u20136.4, plus the interfaces section of Effective Go",checkpoint:l("Define `type Stringer interface{ String() string }`, implement it on a `Name` type, and print the result.",`package main

import "fmt"

func main() {
    // TODO: Define 'type Stringer interface{ String() string }', implement it on a 'Name' type, and print the result.
    fmt.Println("TODO: finish the checkpoint")
}`,"name:go",["The method is already implemented.","Call String through the interface."],`package main

import "fmt"

type Stringer interface{ String() string }

type Name struct{ Value string }

func (n Name) String() string { return "name:" + n.Value }

func main() {
    var s Stringer = Name{Value: "go"}
    fmt.Println(s.String())
}`),problem:"god-shape-area"}),c({id:"god-12-generics",number:12,title:"Type parameters without type erasure",summary:"Write generic functions with constraints, understand comparable and tilde terms, and know when a type parameter is clearer than an interface.",tags:["Generics","Constraints","Type inference","Comparable","Type sets"],objectives:["Write a generic function with a type parameter and an interface constraint.","Use comparable, ordered constraints, and tilde terms correctly.","Decide between generics, interfaces, and concrete code."],body:[e("Generics let a function or type be parameterized by a type. The type parameter is written in square brackets: `func Max[T int | float64](a, b T) T`. The constraint is a type set: T must be one of the listed types, or satisfy an interface. Constraints are checked at compile time, and the function body can use only operations that every type in the set supports. This is not Java erasure and not C++ templates: the compiler type-checks the generic body once, and the implementation strategy may specialize or share code depending on the shape of the types."),e("The `comparable` constraint permits `==` and `!=`. It is required for map keys and for generic search functions that compare values. The `cmp.Ordered` constraint from the `cmp` package covers ordered types and pairs with `cmp.Compare`. The tilde term `~int` means \u201Cany type whose underlying type is int,\u201D which includes a defined type such as `type Count int`. Without the tilde, only the exact predeclared type is allowed. Use tilde when you mean the representation; omit it when you mean the exact type."),n(String.raw`package main

import "fmt"

type Number interface{ ~int | ~float64 }

func Sum[T Number](values []T) T {
    var total T
    for _, value := range values {
        total += value
    }
    return total
}

func main() {
    fmt.Println(Sum([]int{1, 2, 3}))
    fmt.Println(Sum([]float64{1.5, 2.5}))
}`,"The Number constraint admits int and float64, including defined types with those underlying types. The body uses +, which both support."),e("Generic type inference lets callers omit explicit type arguments when the compiler can infer them from the arguments. `Max(1, 2)` infers T=int; `Max[int](1, 2)` is explicit. Inference works from arguments and from assignment context, but not from the result alone. If a function takes no T-typed argument, the caller must supply the type. Keep signatures simple enough that inference works; a generic API that always requires explicit brackets is usually not earning its complexity."),n(String.raw`package main

import "fmt"

func Map[T, U any](values []T, transform func(T) U) []U {
    result := make([]U, 0, len(values))
    for _, value := range values {
        result = append(result, transform(value))
    }
    return result
}

func main() {
    doubled := Map([]int{1, 2, 3}, func(n int) int { return n * 2 })
    labels := Map([]int{1, 2}, func(n int) string { return fmt.Sprint("n=", n) })
    fmt.Println(doubled)
    fmt.Println(labels)
}`,"Map has two type parameters and infers both from the slice and the function. The output slice is allocated with a known length."),e("Generics are not a replacement for interfaces. Use a type parameter when the same algorithm works for multiple types and the operation is expressible in a constraint. Use an interface when the behavior is dynamic or when implementations need to be swapped at run time. Use concrete code when there is only one type; a generic wrapper around one type adds indirection and compile time for no benefit. The standard library\u2019s `slices`, `maps`, and `cmp` packages are good models: small, focused generic functions with clear constraints."),e("Generic types have their own design questions. `type Stack[T any] struct { items []T }` is straightforward. A generic type with a method that introduces another type parameter cannot have methods with type parameters in Go; methods may use the receiver\u2019s parameters but cannot add new ones. If an operation needs a second type parameter, make it a free function. Keep generic types small and avoid exposing their internal slices; a `Stack[T]` that returns its underlying slice lets callers mutate the stack\u2019s state."),d(String.raw`package main

import "fmt"

func Add[T any](a, b T) T {
    return a + b
}

func main() {
    fmt.Println(Add(1, 2))
}`,"compile error: invalid operation: operator + not defined on a (variable of type T constrained by any). The constraint must permit +, for example a union of numeric types."),s("Zero values in generic code","A type parameter\u2019s zero value is the zero value of its instantiated type. `var zero T` is valid for `any` and is the right way to return \u201Cno value\u201D without a type assertion. You cannot compare a T to nil unless the constraint permits nil, and you cannot assume a zero value is meaningful for every type. A generic `First` function that returns `(T, bool)` avoids pretending an empty input has a value; a sentinel zero would be ambiguous for numeric types.","note"),t("What does the constraint `~int` admit?",["Only int","Int and any type whose underlying type is int","Any integer type","Only pointer types"],1,"The tilde admits defined types with the same underlying type. `int8` and `int64` are different underlying types."),t("When is a generic function a poor choice?",["When the same algorithm serves several types","When there is only one concrete type and no reuse","When the constraint is comparable","When type inference works"],1,"A generic wrapper around a single type adds complexity without reuse; concrete code is clearer."),t("What can a method on a generic type add?",["A new type parameter for the method","Only the receiver\u2019s type parameters","A new constraint at run time","Nothing; generic types cannot have methods"],1,"Methods may use the receiver\u2019s type parameters but cannot introduce additional ones."),o("Deep Lab \xB7 A generic maximum",'Write `Max[T cmp.Ordered](a, b T) T` and print the larger of 3 and 9, then of "go" and "rust".',`package main

import (
    "cmp"
    "fmt"
)

func Max[T cmp.Ordered](a, b T) T {
    // Return the larger value.
    return a
}

func main() {
    fmt.Println(Max(3, 9))
    fmt.Println(Max("go", "rust"))
}`,`9
rust`,["Use cmp.Compare and compare the result with 0.","The same function works for ints and strings because both are ordered."],`package main

import (
    "cmp"
    "fmt"
)

func Max[T cmp.Ordered](a, b T) T {
    if cmp.Compare(a, b) > 0 {
        return a
    }
    return b
}

func main() {
    fmt.Println(Max(3, 9))
    fmt.Println(Max("go", "rust"))
}`,"The constraint describes exactly the operations the body needs. Max is type-safe for every ordered type and needs no reflection or interface assertions.")],underHood:"The compiler type-checks a generic function against its constraint, then generates code per instantiation or uses a shape-based representation. The implementation strategy is not part of the language contract. Constraint type sets are interfaces with type terms; a type set can be empty, which makes the function uncallable. Generic code can improve safety and remove duplication, but it can also increase compile time and binary size. Measure before generics become a performance argument.",compare:"Rust monomorphizes generic functions and uses traits with associated types; Java erases generic types and uses boxed values; C++ templates instantiate at compile time with a weaker type system. Go\u2019s constraints are explicit type sets checked at compile time, with implementation details left to the compiler. The result is closer to Rust in safety than Java, but with a smaller feature surface and no operator overloading.",retrieval:{prompt:"You need a function that sums a slice of a named type `type Cents int`. Explain why `func Sum[T int]([]T) T` fails and how to fix it.",answer:"A defined type `Cents` has underlying type int but is not the predeclared type int, so it does not satisfy the exact term `int`. Change the constraint to `~int`, which admits any type whose underlying type is int, or use a numeric interface that includes `~int`. The function body can then use + because the type set guarantees it. If the function must reject other integer widths, enumerate the allowed terms explicitly.",hint:"Exact type term versus underlying-type term."},drill:["Write a generic Contains with a comparable constraint.","Write a generic Sum with a tilde numeric constraint and call it with a defined type.","Write a generic Map and infer both type parameters from arguments.","Try to add a new type parameter to a method on a generic type and read the compiler error."],agenda:["Minutes 0\u201320: run the Sum example with int and float64.","Minutes 20\u201345: write Max with cmp.Ordered and test strings and ints.","Minutes 45\u201370: explore exact terms versus tilde terms with a defined Count type.","Minutes 70\u201395: solve max-of and test ties, negatives, and defined numeric types.","Minutes 95\u2013120: answer the retrieval prompt and decide whether one existing interface should become a generic."],book:"chapter 8, plus the Go generics proposal and the slices/maps/cmp packages",checkpoint:l('Write `First[T any](values []T) T` and print the first value of `[]string{"go", "rust"}`.',`package main

import "fmt"

func main() {
    // TODO: Write 'First[T any](values []T) T' and print the first value of '[]string{"go", "rust"}'.
    fmt.Println("TODO: finish the checkpoint")
}`,"go",["Inference determines T from the argument.","The function can index because the slice type is known for every T."],`package main

import "fmt"

func First[T any](values []T) T {
    return values[0]
}

func main() {
    fmt.Println(First([]string{"go", "rust"}))
}`),problem:"god-max-of"})];var J=[c({id:"god-13-pointers",number:13,title:"Pointers, addresses, and escape",summary:"Use pointers for mutation and identity, respect nil, and understand when a value escapes to the heap without turning every parameter into a pointer.",tags:["Pointers","Memory","Escape analysis","Nil"],objectives:["Choose between passing a value and passing a pointer from mutation and size.","Use address-of, dereference, and nil checks without hiding ownership.","Explain escape analysis and why a pointer can outlive its stack frame."],body:[e("A pointer holds an address. `&x` takes the address of an addressable value, and `*p` reads or writes the value at that address. Passing a pointer lets a function mutate the caller\u2019s value and avoids copying a large struct. Passing a value gives the callee a copy, which is safer when the value is small and should not change. The choice is about semantics first and performance second: a pointer says \u201Cthis function may change or retain this object,\u201D while a value says \u201Cthis is a snapshot.\u201D"),e("A nil pointer is a valid pointer value that points at nothing. Reading through it panics. Methods with pointer receivers can be called on nil if the method checks for it, but that is a specialized technique, not a default. A constructor that can fail should return an error rather than a nil pointer with a hidden contract. A pointer field in a struct often means \u201Coptional\u201D or \u201Cshared\u201D; document which, and decide who owns the pointee and who may mutate it."),n(String.raw`package main

import "fmt"

type Account struct{ balance int }

func (a *Account) Deposit(n int) { a.balance += n }
func (a Account) Balance() int  { return a.balance }

func main() {
    a := Account{}
    a.Deposit(10)
    copyOfA := a
    copyOfA.Deposit(5)
    fmt.Println(a.Balance(), copyOfA.Balance())
}`,"Deposit mutates through the pointer. Copying the Account copies balance, so the second deposit changes only the copy."),e("Escape analysis decides whether a value can live on the stack or must be allocated on the heap. Returning a pointer to a local value forces it to escape; storing a pointer in a global, sending it on a channel that outlives the frame, or capturing it in a closure that escapes can do the same. Escape is not a bug, but it is a cost. `go build -gcflags=-m` reports decisions such as \u201Cmoved to heap.\u201D Do not contort code to avoid every allocation; measure first, then remove the ones that matter."),n(String.raw`package main

import "fmt"

func addOne(n *int) { *n++ }

func main() {
    value := 41
    addOne(&value)
    fmt.Println(value)

    var missing *int
    fmt.Println(missing == nil)
}`,"The address of value is passed explicitly. The nil pointer is comparable to nil; dereferencing it would panic."),e("Go has no pointer arithmetic. You can convert a pointer to `unsafe.Pointer` and then to `uintptr` for low-level work, but the result is not a safe pointer and the garbage collector may move or free the object. The safe language gives you addresses, not array walking. A pointer to a struct field is valid and keeps the whole struct alive; a pointer into a slice element is valid only while that backing array is alive and not reallocated by append."),e("Pointer receivers and pointer parameters are not the same decision. A pointer receiver lets a method mutate its receiver and avoids copying it; it also changes the method set. A pointer parameter is a function-level choice about mutation and identity. Use the smallest mechanism that expresses the contract: a value for a small immutable input, a pointer for a large struct or an output parameter, and a slice for a sequence. Returning a pointer is often a sign that the value has identity beyond the call."),e("A pointer into a slice is a pointer into a backing array, and append can replace that array. If you take `&values[i]` and then append enough elements to force growth, the pointer still refers to the old array while `values` now refers to a new one. The old array remains alive because the pointer keeps it reachable, so the program does not crash; it silently observes a stale copy. The safe rule is to take interior pointers only for a window in which the slice cannot grow, or to store indices and re-read after any append."),n(String.raw`package main

import "fmt"

func appendThree(values *[]int) {
    *values = append(*values, 3)
}

func main() {
    values := []int{1, 2}
    appendThree(&values)
    fmt.Println(values)
}`,"A pointer to a slice header lets the callee replace the header, including length and capacity. This is occasionally useful for append helpers, but it makes the mutation less obvious than returning the new slice."),e("Loop variables are another addressability trap. Before Go 1.22, a range loop reused one variable, so taking its address in every iteration produced several pointers to the same storage. Go 1.22 and later create a new variable per iteration, which makes the natural closure and pointer patterns safe. If a module declares an older language version, the old behavior still applies. Read the `go` directive in go.mod before relying on per-iteration semantics, and prefer passing the value explicitly when a reader could be unsure."),n(String.raw`package main

import "fmt"

func main() {
    var pointers []*int
    for _, value := range []int{1, 2, 3} {
        pointers = append(pointers, &value)
    }
    for _, pointer := range pointers {
        fmt.Print(*pointer, " ")
    }
}`,"With the Go 1.22 range semantics, each iteration has its own value, so the pointers print 1 2 3. An older language version would make every pointer refer to the final value."),t("What happens to a pointer to a slice element after append grows the slice?",["It is automatically updated to the new array","It keeps pointing at the old array and may observe a stale value","The program fails to compile","The garbage collector rejects the pointer"],1,"Append may allocate a new backing array. An existing element pointer remains tied to the old array, which stays alive but is no longer the slice storage."),d(String.raw`package main

import "fmt"

type Point struct{ X, Y int }

func main() {
    p := &Point{X: 1, Y: 2}
    fmt.Println(p->X)
}`,"compile error: syntax error: unexpected -> at end of statement. Go uses p.X for field access through a pointer; there is no arrow operator."),s("Nil is not empty","A nil pointer, a nil slice, a nil map, and a nil interface are different values. A nil slice can be appended to and ranged over; a nil map can be read but not written; a nil pointer must be checked before dereference; a nil interface has no dynamic type. Do not use one nil check as a proxy for another. When an API accepts several optional references, document which nil values are meaningful.","warn"),t("What does passing a pointer to a struct allow?",["The callee to mutate the caller\u2019s struct","The callee to resize the struct","The caller to avoid defining fields","Automatic nil checks"],0,"A pointer gives the callee the address of the caller\u2019s value, so writes through it are visible to the caller."),t("What happens when you dereference a nil pointer?",["It returns the zero value","It panics","It allocates a value","It is a compile error"],1,"Dereferencing nil is a runtime panic. The compiler cannot generally prove the pointer is non-nil."),t("Why can returning &local be safe?",["The stack is never reused","Escape analysis moves the value to the heap","Go uses a garbage-collected stack for all values","The pointer is converted to a value"],1,"If a pointer outlives its frame, the compiler arranges for the value to escape to the heap so the pointer remains valid."),o("Deep Lab \xB7 Mutate through a pointer","Write `increment(n *int)` that adds one through the pointer, call it on 41, and print the result.",`package main

import "fmt"

func increment(n *int) {
    // Add one through the pointer.
}

func main() {
    value := 41
    increment(&value)
    fmt.Println(value)
}`,"42",["Dereference with *n.","*n++ adds one to the pointed-to value."],`package main

import "fmt"

func increment(n *int) {
    *n++
}

func main() {
    value := 41
    increment(&value)
    fmt.Println(value)
}`,"The pointer is explicit at the call site, so the mutation is visible to the reader. A value parameter would have changed only a copy.")],underHood:"A pointer is a machine word containing an address. The garbage collector traces pointers to keep objects alive; an interior pointer to a struct field keeps the whole allocation reachable. Stack frames can grow and move, so a pointer to a stack value is adjusted if the value does not escape. Escape analysis is conservative: an interface conversion, a closure, or a send on a channel may force an allocation even when a human can see a shorter lifetime.",compare:"C exposes pointer arithmetic and manual allocation; Rust distinguishes `&T`, `&mut T`, `Box<T>`, and raw pointers in the type system; Java references are garbage-collected handles with no arithmetic. Go pointers are safe addresses with no arithmetic, and the compiler decides stack versus heap. The model is simpler than C or Rust, but it still requires ownership discipline.",retrieval:{prompt:"A method has a pointer receiver and mutates a field. A caller invokes it on a struct stored in a map value. What happens, and why?",answer:"The call does not compile, because map elements are not addressable, so Go cannot take the address needed for a pointer-receiver method call. Even if the map stored pointers, the method would mutate the pointed-to struct. The repair is to store `*T` values in the map, or retrieve the value, call the method, and write it back. This is a consequence of addressability, not a special map rule.",hint:"Map elements are values, not stable addresses."},drill:["Write a function that swaps two ints through pointers.","Write a method with a pointer receiver and call it on an addressable value.","Store a struct in a map and try a pointer-receiver call; read the compiler error.","Run `go build -gcflags=-m` on a function that returns a pointer and find the escape note."],agenda:["Minutes 0\u201320: run the Account example and draw the original and the copy.","Minutes 20\u201345: write swap and increment functions; test nil behavior.","Minutes 45\u201370: inspect escape analysis output for a returned pointer.","Minutes 70\u201395: solve swap-ends and test an empty slice, one element, and duplicates.","Minutes 95\u2013120: answer the retrieval prompt and document one pointer ownership rule."],book:"chapters 2.3.2 and 7.5, plus the Go memory model",checkpoint:l("Use a pointer to set a local `value` from 1 to 9, then print it.",`package main

import "fmt"

func main() {
    // TODO: Use a pointer to set a local 'value' from 1 to 9, then print it.
    fmt.Println("TODO: finish the checkpoint")
}`,"9",["p points at value.","Assigning through *p changes the original."],`package main

import "fmt"

func main() {
    value := 1
    p := &value
    *p = 9
    fmt.Println(value)
}`),problem:"god-swap-ends"}),c({id:"god-14-composition",number:14,title:"Composition, embedding, and options",summary:"Build behavior by combining small types, use embedding deliberately, and design constructors and functional options that keep invariants intact.",tags:["Composition","Embedding","Options","API design"],objectives:["Use embedding for genuine \u201Cis a\u201D behavior and named fields for \u201Chas a.\u201D","Design a constructor with functional options and validation.","Avoid fragile base types and accidental API exposure through embedding."],body:[e("Go has no inheritance. It composes behavior by embedding one type in another or by holding a value in a named field. Embedding promotes the inner type\u2019s fields and methods to the outer type, which is convenient for small shared behavior: a `Base` with audit fields, a `sync.Mutex`, a `Validator`. It is not subtyping: a `User` that embeds `Base` is not a `Base`, and code that accepts `Base` will not accept `User`. Named fields make the relationship explicit and avoid collisions; embed only when the outer type truly is the inner behavior plus more."),e("Composition also happens through interfaces. A service can hold a `Store` interface, a `Clock` interface, and a `Logger` interface, each small and replaceable in tests. That is dependency injection without a framework. The service\u2019s constructor accepts the interfaces, validates that none is nil, and stores them in unexported fields. The caller decides which concrete implementations to use. This keeps the service independent of a database driver, a real clock, or a logging backend."),n(String.raw`package main

import "fmt"

type Base struct{ ID int }

func (b Base) Describe() string { return fmt.Sprintf("id=%d", b.ID) }

type User struct {
    Base
    Name string
}

func main() {
    u := User{Base: Base{ID: 7}, Name: "ada"}
    fmt.Println(u.ID, u.Name, u.Describe())
}`,"Embedding promotes ID and Describe. User contains a Base; it is not a subtype, and code expecting Base will not accept User."),e("A constructor with many optional settings becomes unreadable when every setting is a positional parameter. Functional options solve that: define `type Option func(*Server) error`, provide `WithPort`, `WithTimeout`, and apply them in `NewServer`. Each option validates its own value. The zero-config constructor remains simple, and callers read like a list of intentions. The cost is a little indirection; the benefit is a stable signature as options grow. Avoid options for required parameters: those belong in the constructor arguments."),n(String.raw`package main

import "fmt"

type Server struct {
    port    int
    timeout int
}

type Option func(*Server) error

func WithPort(port int) Option {
    return func(s *Server) error {
        if port < 1 || port > 65535 {
            return fmt.Errorf("port %d out of range", port)
        }
        s.port = port
        return nil
    }
}

func NewServer(options ...Option) (*Server, error) {
    s := &Server{port: 8080, timeout: 30}
    for _, option := range options {
        if err := option(s); err != nil {
            return nil, err
        }
    }
    return s, nil
}

func main() {
    s, err := NewServer(WithPort(9090))
    fmt.Println(s.port, err)
    _, err = NewServer(WithPort(70000))
    fmt.Println(err)
}`,"The default is valid before options run. A bad option fails the constructor instead of producing a half-configured server."),e("Embedding a mutex is a common trap. `type Cache struct { sync.Mutex; items map[string]int }` promotes Lock and Unlock, which is convenient, but it also exposes locking as part of Cache\u2019s public API and makes copying the struct dangerous. A named field `mu sync.Mutex` is often better: the cache can offer `Get` and `Set` that lock internally, and callers cannot forget or double-lock. Embed when the promoted API is exactly what you want to expose; use a named field when it is an implementation detail."),e("Method promotion can create ambiguity. If two embedded types both have `String`, the outer type has no promoted `String` and a call is a compile error unless you define one. That is a feature: the compiler forces you to resolve the conflict. It can also expose methods you did not intend to promise. Review the method set of an exported type with `go doc`; embedding a large dependency can accidentally make your type satisfy interfaces you never designed for."),d(String.raw`package main

import "fmt"

type A struct{ Name string }
type B struct{ Name string }
type C struct {
    A
    B
}

func main() {
    c := C{A{Name: "a"}, B{Name: "b"}}
    fmt.Println(c.Name)
}`,"compile error: ambiguous selector c.Name. Both embedded types promote Name, so the outer type must choose one explicitly with c.A.Name or c.B.Name."),s("Accept interfaces, return structs","A constructor should usually return a concrete `*Server`, not an interface. The caller can then use every exported method, and the concrete type can grow without breaking an interface promise. Accept small interfaces for the dependencies you need. This keeps the dependency arrow pointing inward and gives tests a narrow surface to fake. Returning an interface is justified when multiple implementations are the point and the concrete type is an implementation detail.","note"),t("What does embedding provide?",["Inheritance and subtype polymorphism","Field and method promotion through composition","Automatic interface implementation","Multiple inheritance"],1,"Embedding places a value inside a struct and promotes its API. It does not create a subtype relationship."),t("When is a functional option appropriate?",["For a required parameter","For an optional setting with validation","To replace every constructor","To hide a global variable"],1,"Options keep the constructor signature stable as optional settings grow, and each option can validate itself."),t("Why might a named mutex field be better than embedding sync.Mutex?",["It locks faster","It keeps locking as an implementation detail","It makes the struct comparable","It avoids allocations"],1,"A named field prevents callers from locking the outer type directly and makes the synchronization policy internal."),o("Deep Lab \xB7 A validated option","Write `WithName` that rejects an empty name and sets the name. Use it to build a `User` named Ada and print the name.",`package main

import "fmt"

type User struct{ name string }

type Option func(*User) error

func WithName(name string) Option {
    // Validate and set the name.
    return func(u *User) error { return nil }
}

func NewUser(options ...Option) (*User, error) {
    u := &User{}
    for _, option := range options {
        if err := option(u); err != nil {
            return nil, err
        }
    }
    return u, nil
}

func main() {
    u, _ := NewUser(WithName("Ada"))
    fmt.Println(u.name)
}`,"Ada",['Return a closure that checks name == "".',"Set u.name only when the value is valid."],`package main

import "fmt"

type User struct{ name string }

type Option func(*User) error

func WithName(name string) Option {
    return func(u *User) error {
        if name == "" {
            return fmt.Errorf("name is required")
        }
        u.name = name
        return nil
    }
}

func NewUser(options ...Option) (*User, error) {
    u := &User{}
    for _, option := range options {
        if err := option(u); err != nil {
            return nil, err
        }
    }
    return u, nil
}

func main() {
    u, _ := NewUser(WithName("Ada"))
    fmt.Println(u.name)
}`,"The option owns its validation, so every construction path gets the same rule. The constructor only decides when to apply options and how to fail.")],underHood:"Embedding is a compiler-level field with an implicit name (the type name). Promotion is resolved at compile time; there is no vtable for the outer type. A promoted method call passes the embedded value or its address as the receiver. If the embedded field is a pointer, promotion dereferences it; a nil embedded pointer makes the promoted call panic. Interface composition through embedding (`type ReadWriter interface { Reader; Writer }`) is a union of method sets, not runtime inheritance.",compare:"Java and C++ use class inheritance with virtual dispatch; Rust uses traits and composition with explicit `impl`; Python uses multiple inheritance and MRO. Go\u2019s embedding is composition with syntactic promotion, and interfaces provide the polymorphism. The design pushes you toward small types and explicit dependencies rather than deep hierarchies.",retrieval:{prompt:"You embed a `Logger` struct in a service to reuse its methods. A caller now calls `service.Log` directly and bypasses your redaction rule. Explain the design error and two repairs.",answer:"Embedding promoted the entire Logger API, so the service accidentally promised direct logging. Repair one: use a named unexported field and expose only the methods the service owns. Repair two: wrap the logger in a small interface with a redacting method and keep the raw logger private. Both keep the redaction rule inside the service; the first is simpler if no substitution is needed.",hint:"Promotion exposes the whole method set, not just the method you wanted."},drill:["Embed a small struct and call a promoted method; then shadow it with an outer method.","Embed two types with the same method and resolve the ambiguity explicitly.","Write a constructor with three functional options and one validation error.","Replace an embedded mutex with a named field and add Get/Set methods."],agenda:["Minutes 0\u201320: run the embedding example and inspect the promoted method set with go doc.","Minutes 20\u201345: build a Server with functional options and test invalid input.","Minutes 45\u201370: reproduce an ambiguous selector and resolve it.","Minutes 70\u201395: solve describe-embedded and test the promoted and overridden methods.","Minutes 95\u2013120: answer the retrieval prompt and review one type for accidental API exposure."],book:"chapters 6.3 and 7.10, plus the functional options article by Dave Cheney",checkpoint:l("Embed a `Name` struct with a `Label()` method in a `User`, then print the promoted label.",`package main

import "fmt"

func main() {
    // TODO: Embed a 'Name' struct with a 'Label()' method in a 'User', then print the promoted label.
    fmt.Println("TODO: finish the checkpoint")
}`,"name:ada",["The Label method is promoted from Name.","Call it on the User value."],`package main

import "fmt"

type Name struct{ Value string }
func (n Name) Label() string { return "name:" + n.Value }

type User struct{ Name }

func main() {
    u := User{Name{Value: "ada"}}
    fmt.Println(u.Label())
}`),problem:"god-describe-embedded"}),c({id:"god-15-error-architecture",number:15,title:"An error architecture, not an error string",summary:"Separate failure categories, wrap at layer boundaries, map errors to transport responses, and keep logs from becoming the only observability.",tags:["Errors","Architecture","Boundaries","Logging"],objectives:["Design a small error taxonomy for a service and map it to transport status.","Decide where to wrap, join, log, and terminate on an error path.","Keep error identity stable while adding human-readable context."],body:[e("A production error architecture has three jobs: tell the caller what happened in a form it can act on, preserve enough context for an operator, and avoid leaking implementation detail across a boundary. That usually means a small set of categories at the domain edge, such as validation, not found, conflict, unavailable, and internal. Each category has an identity, a safe public message, and a mapping to a transport status. The original error stays in the chain for logs; the public response carries only what the caller needs."),e("Wrap at layer boundaries, not at every line. A repository might return `ErrNotFound`; a service wraps it with the operation and identifier; an HTTP handler maps the identity to 404. The service should not know HTTP status codes, and the handler should not parse database strings. A typed error can carry structured fields such as `Field`, `RetryAfter`, or `RequestID`. Use `errors.As` to extract those fields and `errors.Is` for sentinel categories. The message is for humans; the type and sentinel are the API."),n(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

type ConflictError struct{ Key string }

func (e ConflictError) Error() string { return "conflict: " + e.Key }

func classify(err error) string {
    switch {
    case errors.Is(err, ErrNotFound):
        return "404"
    case errors.As(err, new(ConflictError)):
        return "409"
    default:
        return "500"
    }
}

func main() {
    notFound := fmt.Errorf("load user 7: %w", ErrNotFound)
    conflict := fmt.Errorf("create user: %w", ConflictError{Key: "ada"})
    fmt.Println(classify(notFound), classify(conflict), classify(errors.New("boom")))
}`,"The classifier depends on error identity and type, not on message text. Each layer can add context without changing the category."),e("Do not log and return the same error at every layer. That produces duplicate lines and buries the cause. Pick an owner: the outermost handler logs the final error once with request context, while inner layers add context and return. A library should not log at all unless logging is its explicit purpose. If a layer must log because it recovers or retries, it should log the attempt and then return a new error that says what happened, not the same error again."),e("`errors.Join` is useful when an operation has several independent failures, such as closing multiple resources during shutdown. It returns an error whose message lists each cause and whose `Unwrap() []error` exposes them to `errors.Is` and `errors.As`. Join is not a substitute for choosing a primary error; if one failure caused the others, return the cause and attach cleanup failures as context. A joined error should be rare enough that its message remains readable."),e("At a process boundary, decide whether an error is fatal. A configuration error at startup is fatal: log it and exit nonzero. A request validation error is not: return a response and keep serving. A panic is for a broken invariant; a recover middleware can convert it to a 500, but it must log the stack and must not mark the request successful. The goal is not to eliminate every crash; it is to ensure that expected failures are values and unexpected failures are visible."),n(String.raw`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func lookup(key string) (string, error) {
    if key == "" {
        return "", fmt.Errorf("lookup %q: %w", key, ErrNotFound)
    }
    return "value", nil
}

func main() {
    _, err := lookup("")
    fmt.Println(err)
    fmt.Println(errors.Is(err, ErrNotFound))
}`,"The wrapped error prints the context and unwraps to the sentinel. The caller can decide policy without matching the text."),d(String.raw`package main

import (
    "errors"
    "fmt"
)

func main() {
    err := errors.New("boom")
    if errors.Is(err) {
        fmt.Println("matched")
    }
}`,"compile error: not enough arguments in call to errors.Is. errors.Is needs the error and the target to compare against; it is not a one-argument predicate."),s("Public messages versus internal causes","A public error message should be stable, safe, and useful to the caller: \u201Cinvalid email,\u201D \u201Cnot found,\u201D \u201Ctry again later.\u201D It should not contain SQL, file paths, tokens, or stack traces. The internal cause can contain those details and belongs in logs with access controls. Keep the two separate at the boundary instead of trying to sanitize one string for both audiences. A correlation ID lets an operator connect the public response to the detailed log without exposing the details.","warn"),t("Where should an HTTP status code be chosen?",["In the repository","In the HTTP handler that owns the response","In the error message","In a global variable"],1,"The handler translates domain error categories into transport status. The repository should not know HTTP."),t("What is the main risk of logging an error at every layer?",["The error loses its type","Duplicate noise hides the cause","The process exits too early","errors.Is stops working"],1,"Repeated logging multiplies lines and makes the actual failure harder to find. Log once at the handling boundary."),t("When is errors.Join appropriate?",["When one failure caused another","When several independent cleanup failures should all be reported","When you want to hide the cause","When the error is nil"],1,"Join preserves multiple independent causes. If one failure is primary, return it and attach context instead."),o("Deep Lab \xB7 Classify a wrapped error","Return a wrapped `ErrNotFound` from `load` and print `404` when `errors.Is` matches, otherwise `500`.",`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func load() error {
    // Return a wrapped ErrNotFound.
    return nil
}

func main() {
    err := load()
    if errors.Is(err, ErrNotFound) {
        fmt.Println("404")
    } else {
        fmt.Println("500")
    }
}`,"404",["Use fmt.Errorf with %w.","The wrapper can add context such as load:."],`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func load() error {
    return fmt.Errorf("load: %w", ErrNotFound)
}

func main() {
    err := load()
    if errors.Is(err, ErrNotFound) {
        fmt.Println("404")
    } else {
        fmt.Println("500")
    }
}`,"The domain returns an identity; the boundary chooses a status. Neither layer has to parse the message.")],underHood:"Wrapping allocates a small error struct holding a message and the cause. `errors.Is` walks the Unwrap chain until it finds a match or a nil; it also invokes an `Is` method when present. `errors.As` walks the chain and assigns the first matching type to the target. A custom error type should usually be a value or a pointer consistently; mixing them makes As targets surprising. The `%w` verb is handled by fmt and records the cause; `%v` does not.",compare:"Rust\u2019s `thiserror` and `anyhow` split typed library errors from contextual application errors; Java uses checked exceptions and cause chaining; Python uses exception classes and `raise ... from`. Go\u2019s errors are values with no hierarchy, so identity comes from sentinels, types, and the Unwrap chain. The architecture is explicit and testable, but it requires discipline about what each layer promises.",retrieval:{prompt:'A handler receives `fmt.Errorf("load account: %w", ErrNotFound)` and must return 404. Show the check. Then explain why `strings.Contains(err.Error(), "not found")` is unsafe.',answer:"Use `errors.Is(err, ErrNotFound)`. It walks the wrapped chain to the sentinel. A substring check depends on the human-readable message, which can change for clarity, localization, or additional context; another unrelated error can contain the same words; and a sanitized public message may not contain the sentinel text at all. Identity belongs in the chain, not in the prose.",hint:"The chain survives wrapping; text does not carry identity."},drill:["Define three domain error categories and map each to a status.","Wrap a sentinel at two layers and prove errors.Is still finds it.","Define a typed error with a field and extract it with errors.As.","Join two cleanup errors and print the combined message; check errors.Is for one of them."],agenda:["Minutes 0\u201320: run the classifier and trace each error through the chain.","Minutes 20\u201345: design a validation error with field-level details.","Minutes 45\u201370: add a handler mapping and keep the domain free of HTTP imports.","Minutes 70\u201395: solve classify-error and test wrapped, joined, and unknown errors.","Minutes 95\u2013120: answer the retrieval prompt and review one package for duplicate logging."],book:"chapter 5.4 and the errors package documentation; read the Go blog posts on error handling",checkpoint:l("Wrap `ErrNotFound` with the prefix `load: ` and print the wrapped message.",`package main

import "fmt"

func main() {
    // TODO: Wrap 'ErrNotFound' with the prefix 'load: ' and print the wrapped message.
    fmt.Println("TODO: finish the checkpoint")
}`,"load: not found",["Use fmt.Errorf and %w.","Print the resulting error."],`package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("not found")

func main() {
    err := fmt.Errorf("load: %w", ErrNotFound)
    fmt.Println(err)
}`),problem:"god-classify-error"}),c({id:"god-16-testing",number:16,title:"Tests that explain the contract",summary:"Write table-driven tests, test behavior at boundaries, use fuzzing and benchmarks deliberately, and keep tests fast enough to run on every change.",tags:["Testing","Table tests","Fuzzing","Benchmarks"],objectives:["Turn a function contract into table-driven cases with clear names.","Choose between unit, integration, and end-to-end tests from the failure you need to catch.","Use fuzzing and benchmarks as evidence, not decoration."],body:[e("A test is an executable claim about behavior. The claim should be specific enough to fail for the right reason. A table-driven test gives each case a name, an input, and an expected output; `t.Run` makes failures readable and allows subtests to run independently. Test the public contract, not the private implementation. If a refactor that preserves behavior breaks a test, the test was coupled to the wrong thing. If a test passes when the behavior is wrong, it was too weak."),e("Boundaries are where bugs live: empty input, one element, duplicates, zero, negatives, maximum values, invalid UTF-8, canceled contexts, and errors from dependencies. A useful table includes the ordinary case, the boundary, and the failure. Do not write ten cases that all exercise the same branch. Coverage is a map, not a score; a line can be covered without its result being checked. Assert the output and the error identity, not just that the call returned."),n(String.raw`package main

import "fmt"

func classify(n int) string {
    switch {
    case n < 0:
        return "negative"
    case n == 0:
        return "zero"
    default:
        return "positive"
    }
}

func main() {
    cases := []struct {
        name string
        in   int
        want string
    }{
        {"negative", -1, "negative"},
        {"zero", 0, "zero"},
        {"positive", 4, "positive"},
    }
    for _, tc := range cases {
        got := classify(tc.in)
        fmt.Println(tc.name, got == tc.want)
    }
}`,"A table names each case and checks one behavior. In a real test, t.Run(tc.name, ...) would report the failing case by name."),e("Unit tests isolate a function or a small type. Integration tests exercise a real boundary: a database, an HTTP handler with a recorder, a filesystem. End-to-end tests exercise the whole program and are the slowest and most brittle. Most of your tests should be unit tests, with a smaller layer of integration tests for wiring and contracts. Use `httptest` for handlers, `t.TempDir()` for files, and interfaces for external services. Do not mock what you can run cheaply in memory."),n(String.raw`package main

import "fmt"

type Store interface{ Get(key string) (string, bool) }

type MemoryStore map[string]string

func (m MemoryStore) Get(key string) (string, bool) {
    value, ok := m[key]
    return value, ok
}

type Service struct{ store Store }

func (s Service) Lookup(key string) (string, bool) {
    value, ok := s.store.Get(key)
    if !ok {
        return "", false
    }
    return "value:" + value, true
}

func main() {
    service := Service{store: MemoryStore{"go": "deep"}}
    value, ok := service.Lookup("go")
    fmt.Println(value, ok)
}`,"A tiny in-memory fake tests the service without a database. The interface is owned by the consumer and contains only the method the service needs."),e("Fuzzing explores inputs you would not write by hand. A fuzz target takes a string or byte slice, calls the function, and asserts an invariant: no panic, output is valid UTF-8, parsing then formatting round-trips. Go\u2019s fuzzer mutates inputs and saves failing cases in `testdata/fuzz`. Fuzzing is not a replacement for example-based tests; it is a search for edge cases. Run it for a bounded time in CI, and keep the seed corpus small and meaningful."),e("Benchmarks answer \u201Chow expensive,\u201D not \u201Cis it correct.\u201D `testing.Benchmark` runs a function repeatedly and reports nanoseconds per operation and allocations. Use `b.ReportAllocs`, avoid work the compiler can optimize away, and compare only benchmarks with the same shape. A benchmark that includes setup in the timed loop measures setup, not the operation. For performance work, record a baseline, change one thing, and compare distributions rather than a single noisy run."),d(String.raw`package main

import "fmt"

func TestClassify(t *testing.T) {
    got := classify(0)
    if got != "zero" {
        t.Fatalf("got %q", got)
    }
}

func main() {
    fmt.Println("tests live in _test.go files")
}`,"compile error: undefined: testing.T. The testing package is not imported, and tests belong in a _test.go file where the test harness supplies *testing.T."),s("Test names are documentation",'A failure message should say what was expected, what happened, and for which input. `assert.Equal`-style helpers can hide which value was which; a direct comparison with `t.Fatalf("classify(%d) = %q, want %q", input, got, want)` is often clearer. Name subtests after the behavior, not the index. A test that cannot explain its failure costs more time than it saves.',"note"),t("Why use t.Run with table-driven tests?",["To run tests in parallel automatically","To name each case so failures identify the behavior","To avoid assertions","To compile the test faster"],1,"Subtests give each case a name and isolate failure reporting, and can optionally run in parallel."),t("Which is an integration test?",["A pure function with table cases","An HTTP handler exercised through httptest with its real router","A benchmark of string concatenation","A fuzz target for a parser"],1,"The handler and router are real components wired together; only the external boundary may be faked."),t("What does a benchmark measure?",["Correctness of the output","Cost per operation under a defined workload","Test coverage","The number of goroutines"],1,"A benchmark measures time and allocations for a workload; it does not prove correctness."),o("Deep Lab \xB7 A table with a boundary",'Check `classify(0) == "zero"` and `classify(-1) == "negative"` and print two `true` lines.',`package main

import "fmt"

func main() {
    // TODO: Check 'classify(0) == "zero"' and 'classify(-1) == "negative"' and print two 'true' lines.
    fmt.Println("TODO: finish the lab")
}`,`true
true`,["Call classify with 0 and -1.","Compare each result with the expected string and print the boolean."],`package main

import "fmt"

func classify(n int) string {
    if n < 0 {
        return "negative"
    }
    if n == 0 {
        return "zero"
    }
    return "positive"
}

func main() {
    fmt.Println(classify(0) == "zero")
    fmt.Println(classify(-1) == "negative")
}`,"The zero case is a boundary: it is neither positive nor negative. A good table includes it explicitly rather than relying on the default branch.")],underHood:"`go test` compiles the package with its `_test.go` files into a test binary. Tests run in the order they appear within a file unless `t.Parallel` is used; packages may run in parallel. `-count=1` disables the test result cache. `-race` instruments memory accesses to detect data races, at a significant cost. Fuzzing runs the seed corpus first, then mutates; failures are minimized and written to testdata. Benchmarks use a timer that can be stopped and restarted around setup.",compare:"JUnit and pytest rely on discovery, fixtures, and rich assertion libraries; Rust\u2019s built-in test harness uses `#[test]` and `cargo test`; Go keeps tests in the same package with a minimal `testing` API. Go has no built-in mocking framework or assertion DSL, which keeps failures plain but pushes more of the reporting work into the test author\u2019s hands.",retrieval:{prompt:"You are testing a parser. Name four table cases you would include before writing the implementation, and one invariant a fuzz target could check.",answer:"Cases: empty input, a single valid token, a token at the maximum allowed length, and malformed input that must return an error rather than panic. A fuzz invariant: for any input, the parser either returns an error or returns an AST that formats back to a string which parses again without error. The invariant catches panics and round-trip inconsistencies that example tables miss.",hint:"Boundaries, error paths, and a property that should hold for every input."},drill:["Rewrite a set of if-based checks as a named table.","Add a test for empty input and one for a dependency error.","Write an httptest handler test that checks status and body.","Run a fuzz target for 10 seconds and inspect the corpus."],agenda:["Minutes 0\u201320: run the table example and name every branch it covers.","Minutes 20\u201345: write a table test for a classifier, including boundaries.","Minutes 45\u201370: test an HTTP handler with httptest and a fake store.","Minutes 70\u201395: solve pass-rate and test empty, all-fail, and all-pass inputs.","Minutes 95\u2013120: answer the retrieval prompt and add one fuzz invariant."],book:"chapters 11.1\u201311.3, plus the testing package documentation",checkpoint:l('Check that `classify(0)` is `"zero"` and print the boolean.',`package main

import "fmt"

func main() {
    // TODO: Check that 'classify(0)' is '"zero"' and print the boolean.
    fmt.Println("TODO: finish the checkpoint")
}`,"true",["Call classify with 0.","Compare with the string and print the result."],`package main

import "fmt"

func classify(n int) string {
    if n == 0 { return "zero" }
    return "other"
}

func main() {
    fmt.Println(classify(0) == "zero")
}`),problem:"god-pass-rate"}),c({id:"god-17-modules",number:17,title:"Modules, versions, and the dependency contract",summary:"Read a module graph, choose versions deliberately, use replace and workspaces for local development, and keep a library\u2019s compatibility surface small.",tags:["Modules","Semver","Workspaces","Dependencies"],objectives:["Explain go.mod, go.sum, minimal version selection, and semantic import versioning.","Use replace and go.work without committing local-only paths.","Decide when to split a module and how to keep compatibility promises."],body:[e("A module is a versioned collection of packages with a `go.mod` at its root. The module path is the import prefix; the version is a semantic version tag such as `v1.4.2`. Go uses minimal version selection: it chooses the lowest version that satisfies every requirement in the graph, not the newest. That makes builds reproducible and avoids surprise upgrades, but it also means a dependency\u2019s requirements can raise a version globally. `go list -m all` shows the selected versions, and `go mod graph` shows who required what."),e("Semantic import versioning says that a module at v2 or higher must include the major version in its path: `example.com/lib/v2`. That lets v1 and v2 coexist in one build, because they are different import paths. A v0 module has no compatibility promise; a v1 module promises backward compatibility within the major version. Breaking changes require a new major path, not a new tag on the old path. This is a social contract enforced by the import path, not by the compiler."),n(String.raw`package main

import (
    "fmt"
    "strings"
)

func main() {
    module := "example.com/ledger/v2"
    parts := strings.Split(module, "/")
    fmt.Println(parts[len(parts)-1])
    fmt.Println(strings.HasSuffix(module, "/v2"))
}`,"A major version suffix is part of the import path. v1 and v2 can be imported side by side because they are different paths."),e("`go.sum` records checksums for module content. It is not a lockfile in the npm sense: it does not pin the selected version graph, but it verifies that the content you download matches what was reviewed. Commit it for applications and libraries. `GONOSUMDB`, `GONOPROXY`, and `GOPRIVATE` control checksum database and proxy behavior for private modules; prefer `GOPRIVATE` plus a proper proxy over disabling verification globally. A missing go.sum entry is a supply-chain question, not a formatting nuisance."),e("`replace` rewrites a module path or version to another location. It is useful for local development and for testing a fork, but it is not a publishing mechanism: a replace in your go.mod is not applied to consumers of your module. Do not commit a replace that points at `../local-checkout`; it breaks everyone else. A `go.work` file is better for multi-module local development because it is explicitly a workspace file and can be kept out of the published module. Use `go work sync` to reconcile requirements."),n(String.raw`package main

import "fmt"

func compatible(current, next string) bool {
    return current == next
}

func main() {
    fmt.Println(compatible("v1.9.0", "v1.10.0"))
    fmt.Println(compatible("v2.0.0", "v1.9.0"))
}`,"This toy comparison illustrates the compatibility rule: v1 minors are compatible; a new major is a different contract and usually a different import path."),e("Vendoring copies module source into `vendor/`. It makes a build independent of the network and the module proxy, at the cost of a larger repository and an explicit `go mod vendor` step after dependency changes. Use it when the build environment cannot reach a proxy or when review requires the exact dependency source. Do not use it to avoid understanding the module graph. `go mod verify` still checks the cache, and `go mod tidy` is what reconciles go.mod and go.sum with the imports actually used; run it deliberately, review the diff, and never let a tool silently add a dependency."),v(String.raw`go work init ./app ./shared
go work use ./tools
go work sync
go mod tidy
go mod verify
go list -m all`,"A workspace joins local modules for development without publishing replace directives. The last three commands reconcile and inspect the dependency graph."),e("Split a module when it has an independent release cadence, a genuinely separate dependency set, or a boundary you want to version independently. Do not split because the directory tree looks large. Every module adds a version, a tag, a compatibility promise, and a dependency graph. A single module with `internal/` packages is often the right default. If a subpackage needs a heavy dependency that most consumers do not, that is a reason to split; if it is just organization, use packages."),d(String.raw`package main

import "fmt"

func main() {
    fmt.Println("module example.com/ledger/v2")
    fmt.Println(undefinedModuleSymbol)
}`,"compile error: undefined: undefinedModuleSymbol. A module path does not create symbols; imports and declarations do."),s("Do not fight minimal version selection","If you need a newer version than the graph selects, require it explicitly with `go get example.com/lib@v1.5.0`. If a dependency requires a version you cannot use, `replace` or a fork may be a temporary fix, but the long-term answer is to upgrade or isolate the dependency. MVS is not \u201Coldest is best\u201D; it is \u201Cthe lowest version that satisfies every stated requirement,\u201D which keeps builds stable until someone deliberately raises a requirement.","note"),t("What version does Go select when two modules require different compatible versions?",["The newest","The lowest version satisfying all requirements","The version in go.sum","A random compatible version"],1,"Minimal version selection picks the lowest version that satisfies the graph."),t("Why does a v2 module need /v2 in its path?",["To make the binary larger","To allow v1 and v2 to coexist","To enable semantic versioning checks","To avoid go.sum"],1,"The major suffix makes the import path unique, so both major versions can be in one build."),t("What is a go.work file for?",["Publishing a module","Developing several modules together locally","Replacing go.sum","Pinning a compiler version"],1,"A workspace lets local modules resolve each other without publishing or committing replace directives."),o("Deep Lab \xB7 Read the major","Given `example.com/ledger/v2`, print `v2` and `true` for the suffix check.",`package main

import "fmt"

func main() {
    // TODO: Given 'example.com/ledger/v2', print 'v2' and 'true' for the suffix check.
    fmt.Println("TODO: finish the lab")
}`,`v2
true`,["Split the path on / and take the last part.",'Use strings.HasSuffix(module, "/v2").'],`package main

import (
    "fmt"
    "strings"
)

func main() {
    module := "example.com/ledger/v2"
    parts := strings.Split(module, "/")
    fmt.Println(parts[len(parts)-1])
    fmt.Println(strings.HasSuffix(module, "/v2"))
}`,"The major version is visible in the import path, which is what lets two incompatible contracts coexist in one program.")],underHood:"The module cache lives under `GOMODCACHE`, keyed by module path and version, with a download cache and extracted source. `go.sum` hashes the module zip and its go.mod. The go command verifies downloads against sum.golang.org unless the module matches GOPRIVATE or GONOSUMDB. `go mod tidy` adds missing requirements and removes unused ones but does not upgrade versions arbitrarily. A `vendor/` directory, when present, makes builds use checked-in source; it is a deployment choice, not a default.",compare:"npm allows multiple versions of a package in one tree and installs the newest matching semver; Maven and Gradle resolve to a single version, often the highest; Cargo uses a lockfile and semver-compatible resolution. Go\u2019s MVS chooses the lowest satisfying version and makes major versions distinct import paths. The model is conservative and reproducible, at the cost of explicit upgrades.",retrieval:{prompt:"A dependency\u2019s go.mod requires `example.com/lib v1.4.0`, your go.mod requires v1.2.0, and another dependency requires v1.6.0. Which version is selected, and how would you intentionally use v1.7.0?",answer:"MVS selects v1.6.0, the lowest version that satisfies all requirements. To use v1.7.0, add an explicit requirement with `go get example.com/lib@v1.7.0` or edit go.mod, then run `go mod tidy`. The selected version is recorded in the module graph, not in go.sum alone; go.sum verifies content for whichever versions are downloaded.",hint:"Minimal version selection satisfies the maximum lower bound."},drill:["Create two local modules and connect them with a replace; then move the replace into go.work.","Run `go list -m all` and `go mod graph`; find one indirect requirement.","Add a v2 module path and import it alongside v1 in a toy example.","Run `go mod tidy` after deleting an import and inspect the diff."],agenda:["Minutes 0\u201320: inspect a go.mod and map each directive to its purpose.","Minutes 20\u201345: create a local dependency and resolve it with replace, then with go.work.","Minutes 45\u201370: trace MVS with two conflicting compatible requirements.","Minutes 70\u201395: solve canonical-import and normalize version suffixes.","Minutes 95\u2013120: answer the retrieval prompt and write a dependency upgrade policy."],book:"chapter 10 and the Go modules reference; read the semantic import versioning proposal",checkpoint:l("Print the last path element of `example.com/ledger/v2` using strings.Split.",`package main

import "fmt"

func main() {
    // TODO: Print the last path element of 'example.com/ledger/v2' using strings.Split.
    fmt.Println("TODO: finish the checkpoint")
}`,"v2",["Split on the slash.","Index the final element with len(parts)-1."],`package main

import (
    "fmt"
    "strings"
)

func main() {
    parts := strings.Split("example.com/ledger/v2", "/")
    fmt.Println(parts[len(parts)-1])
}`),problem:"god-canonical-import"}),c({id:"god-18-encoding",number:18,title:"Encoding at the boundary",summary:"Use JSON tags and streaming decoders, validate before trusting, and keep wire formats from leaking into domain types.",tags:["JSON","Encoding","Validation","Streaming"],objectives:["Map a wire format to a domain type with explicit tags and validation.","Choose between Unmarshal, Decoder, and streaming for different payload sizes.","Handle unknown fields, nulls, numbers, and versioning without silent data loss."],body:[e('Encoding is a boundary, not a formatting detail. A JSON payload is untrusted bytes from another system; the domain type is a validated value your program can rely on. Keep the two separate when their shapes diverge, and use a small DTO at the edge to decode, validate, and translate. Tags such as `json:"name"` define the wire name; `json:"-"` excludes a field; `omitempty` omits zero values on marshal. A tag is a compatibility promise: renaming it breaks clients even if the Go field is unchanged.'),e("`json.Unmarshal` reads the whole payload into memory. `json.NewDecoder(r).Decode(&v)` streams from a reader and is the right default for HTTP bodies and large files. A decoder can enforce a size limit with `http.MaxBytesReader` or an `io.LimitReader`. It can reject unknown fields with `DisallowUnknownFields`, which is useful for strict configuration and dangerous for forward-compatible APIs. Decide explicitly whether unknown fields are an error, ignored, or preserved."),n(String.raw`package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    ID    int    `+`\`json:"id"\`
    Name  string \`json:"name"\`
    Email string \`json:"email,omitempty"\`
}

func main() {
    data := []byte(\`{"id":7,"name":"ada"}\`)
    var user User
    if err := json.Unmarshal(data, &user); err != nil {
        panic(err)
    }
    fmt.Println(user.ID, user.Name, user.Email)

    encoded, _ := json.Marshal(user)
    fmt.Println(string(encoded))
}`,"The tags define the wire names. The missing email stays empty and is omitted on marshal because of omitempty."),e("JSON numbers decode into `float64` when the target is `any`, which loses precision for large integers. Decode into a typed struct or use `json.Decoder.UseNumber` when the exact representation matters. A null into a non-pointer field leaves the zero value; a null into a pointer sets it to nil. That distinction can encode \u201Cabsent\u201D versus \u201Cexplicitly zero,\u201D but only if the type preserves it. Do not use `omitempty` on a field where zero is a meaningful value unless the wire contract says so."),n(String.raw`package main

import (
    "encoding/json"
    "fmt"
    "strings"
)

type Event struct {
    Type string          `+`\`json:"type"\`
    Data json.RawMessage \`json:"data"\`
}

func main() {
    decoder := json.NewDecoder(strings.NewReader(\`{"type":"created","data":{"id":7}}\`))
    decoder.DisallowUnknownFields()
    var event Event
    if err := decoder.Decode(&event); err != nil {
        panic(err)
    }
    fmt.Println(event.Type, string(event.Data))
}`,"RawMessage defers decoding of the payload until the event type is known. DisallowUnknownFields makes the envelope strict."),e("Versioning a wire format is easier when the envelope carries a version and the payload is decoded lazily. Add fields, do not repurpose them; keep old readers working during a rollout. A boolean that once meant \u201Cenabled\u201D cannot later mean \u201Cdisabled\u201D without a new field. For breaking changes, introduce a new endpoint or a new version key. Test round-trips and old payloads explicitly. A JSON schema or contract test catches drift earlier than a production incident."),e("Other encodings follow the same boundary rule. `encoding/xml` uses struct tags and is stricter about structure; `encoding/csv` needs explicit header and quoting policy; protobuf and MessagePack have their own schemas and compatibility rules. The common mistake is to decode directly into a domain entity with database tags, JSON tags, and validation all on one struct. That couples the wire format, storage format, and business rules, so a change to one becomes a migration for all three. Use separate types when the shapes differ."),n(String.raw`package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    name string `+`\`json:"name"\`
}

func main() {
    var user User
    err := json.Unmarshal([]byte(\`{"name":"ada"}\`), &user)
    fmt.Println(err, user.name)
}`,"This compiles and runs, but prints `<nil> ` \u2014 the unexported field is invisible to encoding/json, so the value is silently discarded. Exported fields are required for the default codec."),d(String.raw`package main

import "encoding/json"

func main() {
    var data []byte
    json.Marshal(data, nil)
}`,"compile error: too many arguments in call to json.Marshal. Marshal takes exactly one value; check the signature before guessing."),s("Unknown fields are a policy decision","Strict decoding catches typos in configuration and contract drift in internal APIs. Lenient decoding lets older services ignore fields added by newer producers, which is essential for rolling upgrades. There is no universal right answer. Choose per boundary: strict for config and admin input, lenient for public APIs where clients may send extra data, and explicit versioning when the meaning changes. Document the choice next to the decoder.","warn"),t("Which decoder should you use for a large HTTP request body?",["json.Unmarshal after io.ReadAll","json.NewDecoder on the body","fmt.Scan","A regexp"],1,"A streaming decoder avoids buffering the whole payload and can stop at the first invalid value."),t("What happens when JSON has a field not present in the struct?",["It always errors","It is ignored unless DisallowUnknownFields is set","It is stored in a map","It overwrites the next field"],1,"The default decoder ignores unknown fields; DisallowUnknownFields makes them an error."),t("Why can decoding a large integer into any lose precision?",["JSON only supports floats","The default number type is float64","Go integers are 32-bit","The decoder rounds all values"],1,"Without UseNumber or a typed target, numbers become float64 and lose integer precision beyond 2^53."),o("Deep Lab \xB7 Round-trip a tagged struct",'Decode `{"id":7,"name":"ada"}` into a User with json tags, then print the ID and name.',`package main

import "fmt"

func main() {
    // TODO: Decode '{"id":7,"name":"ada"}' into a User with json tags, then print the ID and name.
    fmt.Println("TODO: finish the lab")
}`,"7 ada",["Use json.Unmarshal with a []byte payload.","Print user.ID and user.Name."],`package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    ID   int    \`json:"id"\`
    Name string \`json:"name"\`
}

func main() {
    var user User
    if err := json.Unmarshal([]byte(\`{"id":7,"name":"ada"}\`), &user); err != nil {
        panic(err)
    }
    fmt.Println(user.ID, user.Name)
}`,"The tags connect wire names to Go fields. Without them, the codec falls back to case-insensitive field names, which is convenient but not a stable contract.")],underHood:"encoding/json reflects over exported fields, caches type metadata, and calls MarshalJSON/UnmarshalJSON when a type implements them. A decoder buffers tokens and can stream arrays and objects; it does not load the entire input unless you ask it to. Struct tags are read at run time by reflection, so a malformed tag is silently ignored; tests are the safety net. HTML escaping is on by default for strings, which is why `<` appears as `\\u003c` in marshaled output.",compare:"Python\u2019s json module maps to dicts and lists dynamically; Rust\u2019s serde derives encoders at compile time and makes unknown-field policy explicit; Java\u2019s Jackson uses annotations and a runtime mapper. Go\u2019s encoding/json is reflection-based and simple, with tags as the contract. It is slower than generated codecs but predictable, and it keeps the standard library dependency-free.",retrieval:{prompt:"A JSON API adds a new optional field. Your service uses DisallowUnknownFields. What happens during a rolling deploy, and how do you fix the policy?",answer:"The old service rejects payloads containing the new field, so requests fail even though the field is optional. During a rolling upgrade, strict decoding is the wrong policy at that boundary. Remove DisallowUnknownFields for the public payload, or gate strictness by endpoint/version and add the field to the struct first. Keep strict decoding for configuration where unknown keys usually indicate a typo.",hint:"Old readers and new writers coexist during a rollout."},drill:["Add JSON tags to a struct and round-trip it.","Decode a payload with an unknown field under both policies.","Use json.RawMessage to defer decoding an event payload.","Decode a large integer into any and into json.Number; compare the results."],agenda:["Minutes 0\u201320: run the tagged struct example; inspect the marshaled bytes.","Minutes 20\u201345: compare Unmarshal with Decoder and add a body size limit.","Minutes 45\u201370: design an event envelope with RawMessage and a version field.","Minutes 70\u201395: solve json-kind and handle null, number, and missing fields.","Minutes 95\u2013120: answer the retrieval prompt and write a wire-compatibility test."],book:"chapter 4.5 and the encoding/json documentation",checkpoint:l('Marshal a struct with `Name string` tagged `json:"name"` and print the JSON.',`package main

import "fmt"

func main() {
    // TODO: Marshal a struct with 'Name string' tagged 'json:"name"' and print the JSON.
    fmt.Println("TODO: finish the checkpoint")
}`,'{"name":"ada"}',["json.Marshal returns bytes and an error.","Convert the bytes to a string to print them."],`package main

import (
    "encoding/json"
    "fmt"
)

type User struct {
    Name string \`json:"name"\`
}

func main() {
    data, _ := json.Marshal(User{Name: "ada"})
    fmt.Println(string(data))
}`),problem:"god-json-kind"})];var _=[c({id:"god-19-goroutines",number:19,title:"Goroutines are cheap, not free",summary:"Start work concurrently, wait for it correctly, and treat every goroutine as an owner of a lifetime that must end.",tags:["Goroutines","WaitGroup","Scheduling","Lifecycle"],objectives:["Start goroutines and wait for completion without racing the main function.","Explain why goroutine leaks happen and how to give every goroutine an exit.","Use indexed results and synchronization instead of unsynchronized shared writes."],body:[e("A goroutine is a function running concurrently with the rest of the program. The `go` statement starts it and returns immediately; the caller does not receive a handle, a future, or an error. That simplicity is the point, and it is also the trap: once started, a goroutine has its own lifetime. If `main` returns, the program exits and every goroutine dies with it. If a goroutine blocks forever on a channel nobody reads, it leaks memory and whatever it references. Every goroutine needs a clear owner and a clear exit."),e("`sync.WaitGroup` is the basic join primitive. `Add(n)` before starting the goroutines, `Done()` when each finishes, and `Wait()` in the owner. Never call `Add` concurrently with `Wait` when the counter could be zero; the usual pattern is to add before the `go` statement. A `defer wg.Done()` at the top of the goroutine ensures the count is released even on an early return. A WaitGroup is not a semaphore and does not propagate errors; pair it with a results slice or an error channel when the work can fail."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    const workers = 3
    results := make([]int, workers)
    var wg sync.WaitGroup
    for i := 0; i < workers; i++ {
        wg.Add(1)
        go func(index int) {
            defer wg.Done()
            results[index] = index * index
        }(i)
    }
    wg.Wait()
    fmt.Println(results)
}`,"Each goroutine writes a distinct index, so no lock is needed. Passing i as a parameter makes the intended value explicit."),e("Starting a goroutine inside a loop is safe in Go 1.22 and later because each iteration gets a fresh variable for `for range`. The older bug was capturing the loop variable and seeing the final value in every goroutine. Passing the value as a parameter remains the clearest style, especially when the closure also captures other state. Do not rely on the language version implicitly; make the capture obvious. A reader should be able to tell which value each goroutine receives without knowing the release notes."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    total := 0
    var mu sync.Mutex
    for i := 1; i <= 3; i++ {
        wg.Add(1)
        go func(n int) {
            defer wg.Done()
            mu.Lock()
            total += n
            mu.Unlock()
        }(i)
    }
    wg.Wait()
    fmt.Println(total)
}`,"The mutex protects the shared total. Without it, the three writes are a data race and the result is undefined."),e("The Go scheduler multiplexes many goroutines onto a smaller number of operating-system threads. A goroutine starts with a small stack that grows as needed, so creating thousands is normal; creating millions without a bound is still a denial-of-service risk. Blocking operations such as channel sends, network reads, and sleeps park the goroutine and let the scheduler run others. A tight CPU loop without preemption points can delay other goroutines, though modern Go has asynchronous preemption. Concurrency is not parallelism: parallelism requires multiple cores and enough runnable work."),e("A goroutine leak is a lifetime bug. Common shapes: a sender blocks forever because the receiver returned early; a worker waits on a context that is never canceled; a producer ranges over a channel that is never closed; a `select` waits on a signal that no one sends. The repair is ownership: the goroutine that creates a child should define how it stops it, usually with a context or a done channel, and should wait for it to stop before returning. `runtime.NumGoroutine()` can reveal a leak in a test, but the design should make the exit path obvious."),A(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    wg.Done()
    wg.Wait()
    fmt.Println("done")
}`,"runtime panic: sync: negative WaitGroup counter. Done before Add decrements below zero; the counter must be incremented before the goroutine is started."),e("A buffered channel can act as a counting semaphore without a third-party package. Fill it with one token per allowed concurrent operation, acquire by sending, release by receiving, and the buffer size is the concurrency limit. This is useful when work arrives dynamically and a fixed worker pool would need its own queue. The semaphore does not wait for the goroutines; pair it with a WaitGroup or a result channel that the caller drains before returning. If acquisition can block, select on the semaphore and a done channel so shutdown does not deadlock."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    semaphore := make(chan struct{}, 2)
    var workers sync.WaitGroup
    for i := 1; i <= 4; i++ {
        workers.Add(1)
        go func(id int) {
            defer workers.Done()
            semaphore <- struct{}{}
            defer func() { <-semaphore }()
            fmt.Println("worker", id)
        }(i)
    }
    workers.Wait()
    fmt.Println("done")
}`,"At most two workers hold a semaphore token at once. The WaitGroup makes main wait for every worker, not just the semaphore."),t("What does a buffered channel used as a semaphore control?",["The number of values sent","The number of concurrent holders","The lifetime of the goroutines","The order of completion"],1,"The buffer capacity is the concurrency limit; a send acquires a slot and a receive releases it."),s("Do not start a goroutine you cannot stop","Before writing `go work()`, answer three questions: who waits for it, how does it learn to stop, and what happens to its error? If the answer is \u201Cnobody,\u201D you have created a leak or a silent failure. A request-scoped goroutine should receive the request context. A background worker should receive a process context canceled at shutdown. A fire-and-forget goroutine is acceptable only when it is genuinely bounded and its failure is irrelevant, which is rarer than it sounds.","warn"),t("What does the go statement return?",["A future","An error","Nothing","A channel"],2,"The go statement starts a goroutine and returns immediately; there is no handle or result."),t("Why call wg.Add before starting the goroutine?",["To make the goroutine faster","To ensure the counter is set before Wait can observe zero","To avoid a data race on the function","To allocate a stack"],1,"Adding before the goroutine starts prevents Wait from returning before the work is registered."),t("What is a goroutine leak?",["A goroutine that uses too much CPU","A goroutine that blocks forever because its exit path is missing","A goroutine that panics","A goroutine scheduled on the wrong core"],1,"A leaked goroutine remains blocked and retains its stack and referenced objects."),o("Deep Lab \xB7 Handoff through a channel","Start one goroutine that sends 7 on a channel; receive it in main and print it.",`package main

import "fmt"

func main() {
    values := make(chan int)
    go func() {
        // Send 7.
    }()
    fmt.Println(<-values)
}`,"7",["Send on the channel inside the goroutine.","The receive in main unblocks the send."],`package main

import "fmt"

func main() {
    values := make(chan int)
    go func() {
        values <- 7
    }()
    fmt.Println(<-values)
}`,"The channel is both the handoff and the synchronization. Main cannot receive before the goroutine sends, and the send completes when main receives.")],underHood:"The Go runtime maintains a queue of runnable goroutines per processor (P) and schedules them onto OS threads (M). A goroutine\u2019s stack starts small and grows by copying; pointers into the stack are adjusted. Channel operations and system calls park goroutines and let the scheduler run others. `GOMAXPROCS` controls the number of Ps, not the number of goroutines. The race detector instruments memory accesses and reports conflicting unsynchronized reads and writes, but only for executions it observes.",compare:"Java threads are OS-backed and relatively expensive; Python threads are limited by the GIL for CPU work; Rust\u2019s threads are OS threads with ownership-checked shared state. Go\u2019s goroutines are runtime-scheduled and cheap enough for per-request or per-item concurrency, but the language does not prevent leaks or races. The discipline is architectural, not enforced by the type system.",retrieval:{prompt:"A function starts a goroutine that sends on an unbuffered channel and returns without receiving. Explain the leak and two ways to fix the API.",answer:"The sender blocks forever because no receiver is ready, so the goroutine and its stack leak. Repair one: make the channel buffered with capacity one so the send can complete and the goroutine can exit. Repair two: pass a context or done channel and select on it so the sender can abandon the send when the caller leaves. Buffering hides the timing problem; cancellation expresses the lifetime contract.",hint:"Who is supposed to receive, and what happens when they leave?"},drill:["Start three goroutines that write distinct indexes and wait with a WaitGroup.","Remove the mutex from a shared counter and run with -race.","Create a goroutine that blocks on a channel and observe the leak with runtime.NumGoroutine.","Fix the leak with a buffered channel and then with a done channel."],agenda:["Minutes 0\u201320: run the indexed-results example and trace the WaitGroup count.","Minutes 20\u201345: reproduce a shared-counter race and fix it with a mutex.","Minutes 45\u201370: build a leaking sender, then repair it two ways.","Minutes 70\u201395: solve worker-chunks and test zero, one, and many items.","Minutes 95\u2013120: answer the retrieval prompt and review one goroutine for an exit path."],book:"chapter 8.1 and the Go memory model; read the scheduler design document",checkpoint:l("Start a goroutine that sends 5, receive it, and print the value.",`package main

import "fmt"

func main() {
    // TODO: Start a goroutine that sends 5, receive it, and print the value.
    fmt.Println("TODO: finish the checkpoint")
}`,"5",["The goroutine sends on the unbuffered channel.","Main receives and prints the value."],`package main

import "fmt"

func main() {
    ch := make(chan int)
    go func() { ch <- 5 }()
    fmt.Println(<-ch)
}`),problem:"god-worker-chunks"}),c({id:"god-20-channels",number:20,title:"Channels carry ownership",summary:"Use buffered and unbuffered channels for handoff, close only from the sender, and design shutdown so receivers never block forever.",tags:["Channels","Buffering","Close","Range"],objectives:["Choose buffered or unbuffered channels from the synchronization the design needs.","Close channels from the sender and range safely over a closed channel.","Recognize deadlocks, send-on-closed panics, and orphaned receivers."],body:[e("A channel is a typed queue with synchronization built in. An unbuffered channel is a rendezvous: the sender blocks until a receiver is ready. A buffered channel decouples the two up to its capacity; sends block only when the buffer is full, and receives block only when it is empty. The buffer size is a design decision, not a performance dial. A buffer of one can turn a synchronous handoff into a non-blocking \u201Cleave a message\u201D operation; a large buffer can hide backpressure until memory becomes the problem."),e("Close signals that no more values will be sent. Receivers can range over a channel and exit when it closes; a receive from a closed channel returns the zero value immediately, with `ok == false`. Only the sender should close, and only when it is the sole sender or has coordinated the senders. Sending on a closed channel panics. Closing a channel twice panics. A nil channel blocks forever on send and receive, which can be useful in a select to disable a case, but is a bug in ordinary code."),n(String.raw`package main

import "fmt"

func main() {
    values := make(chan int, 3)
    for i := 1; i <= 3; i++ {
        values <- i
    }
    close(values)
    for value := range values {
        fmt.Println(value)
    }
}`,"The buffer lets the sends complete before the receive loop starts. Closing after the last send lets range terminate."),e("Channel direction is part of the type. `chan int` is bidirectional; `<-chan int` is receive-only; `chan<- int` is send-only. A function that only consumes should accept `<-chan T`; a function that only produces should return `<-chan T` or accept `chan<- T`. Direction prevents accidental sends and documents ownership. A producer can return a receive-only channel and keep the send side private, ensuring callers cannot close it out from under the producer."),n(String.raw`package main

import "fmt"

func produce() <-chan int {
    values := make(chan int)
    go func() {
        defer close(values)
        for i := 1; i <= 3; i++ {
            values <- i
        }
    }()
    return values
}

func main() {
    total := 0
    for value := range produce() {
        total += value
    }
    fmt.Println(total)
}`,"The producer owns the send side and closes it. The caller receives a read-only view and cannot send or close."),e("Deadlock is a cycle of waits. A single goroutine sending on an unbuffered channel with no receiver blocks forever; two goroutines each waiting for the other\u2019s send form a cycle. The runtime detects when all goroutines are asleep and reports \u201Call goroutines are asleep - deadlock!\u201D It cannot detect a partial deadlock where one unrelated goroutine keeps running. Design shutdown so every sender has a receiver and every receiver has a close or cancellation path. A `select` with a done channel is often the cleanest exit."),e("Do not use channels as a universal replacement for mutexes. A counter shared by several goroutines is simpler with a mutex or atomic; a channel adds a goroutine, a buffer, and a shutdown protocol. Use channels for ownership transfer, pipelines, and signaling; use mutexes for protecting a data structure. The Go proverb \u201Cshare memory by communicating\u201D is guidance about ownership, not a ban on locks. The right tool is the one that makes the invariant obvious."),e("A worker pool is the canonical fan-out/fan-in shape. One goroutine owns the jobs channel and closes it after producing; several workers range over jobs and send results; one goroutine waits for the workers and closes results. The consumer ranges over results without knowing the worker count. The WaitGroup is not protecting shared state; it is counting workers so exactly one goroutine can close the result channel after the last send. Get that ownership wrong and the consumer either hangs or panics on a send after close."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    jobs := make(chan int)
    results := make(chan int)
    var workers sync.WaitGroup

    for i := 0; i < 3; i++ {
        workers.Add(1)
        go func() {
            defer workers.Done()
            for job := range jobs {
                results <- job * job
            }
        }()
    }

    go func() {
        workers.Wait()
        close(results)
    }()

    go func() {
        for i := 1; i <= 4; i++ {
            jobs <- i
        }
        close(jobs)
    }()

    total := 0
    for result := range results {
        total += result
    }
    fmt.Println(total)
}`,"Three workers consume jobs, the waiter closes results only after every worker returns, and the consumer ranges to completion. The result is 1+4+9+16 = 30."),e("Bounded concurrency is a resource decision. A pool of three is not automatically better than three ad-hoc goroutines; the point is that the number is chosen and enforced. If jobs arrive from a network, a bounded queue plus a fixed pool applies backpressure instead of spawning one goroutine per request. If a worker sends a result to a consumer that has already left, the worker blocks forever unless the send selects on a done channel. A pool without a cancellation path is a leak with extra structure."),t("Who should close the results channel in a fan-in?",["The consumer","A goroutine that waits for every producer to finish","Each worker","The jobs producer"],1,"Exactly one party must close after the last send. Waiting for all workers and then closing is the standard fan-in pattern."),d(String.raw`package main

import "fmt"

func main() {
    values := make(chan int)
    values <- "seven"
    fmt.Println(<-values)
}`,'compile error: cannot use "seven" (untyped string constant) as int value in send. A channel carries one element type.'),s("Buffer size is not a magic number","A buffer of one is useful for a single in-flight handoff or a non-blocking signal. A buffer of the number of workers can reduce contention when each worker sends exactly one result. A very large buffer usually means you are hiding a throughput mismatch rather than solving it. Measure queue length and blocking time; if the producer is much faster than the consumer, add backpressure or scale the consumer, not another zero.","note"),t("When should a channel be closed?",["Whenever the receiver is done","By the sender when no more values will be sent","Before every receive","Only at program exit"],1,"Closing is a sender-side signal. Receivers can range or check ok; they should not close a channel they do not own."),t("What does receiving from a closed channel return?",["It blocks forever","The zero value and false for ok","A panic","The last value again"],1,"A closed channel is always ready to receive; the value is the element zero and ok is false."),t("What is an unbuffered channel useful for?",["Decoupling producer and consumer completely","A rendezvous that synchronizes sender and receiver","Storing many values","Avoiding goroutines"],1,"An unbuffered send completes only when a receiver is ready, making it a synchronization point."),o("Deep Lab \xB7 Produce, close, sum","Send 1 and 2 on a buffered channel, close it, range over it, and print the sum.",`package main

import "fmt"

func main() {
    // TODO: Send 1 and 2 on a buffered channel, close it, range over it, and print the sum.
    fmt.Println("TODO: finish the lab")
}`,"3",["Send both values before closing.","Range over the channel and add each value."],`package main

import "fmt"

func main() {
    values := make(chan int, 2)
    values <- 1
    values <- 2
    close(values)
    total := 0
    for value := range values {
        total += value
    }
    fmt.Println(total)
}`,"The buffer allows both sends before the receive loop. Closing marks the end of the stream, so range terminates without a separate count.")],underHood:"A channel is a runtime structure with a lock, a ring buffer, and queues of waiting senders and receivers. An unbuffered send hands the value directly to a waiting receiver or parks the sender. A buffered send copies into the buffer and wakes a receiver if one is waiting. Closing marks the channel and wakes all waiters; receivers drain the buffer first. A nil channel has no structure and blocks forever, which is why a nil case in select is simply disabled.",compare:"Rust\u2019s channels are typed and ownership-aware, with `mpsc` for multiple producers and one consumer; Java\u2019s BlockingQueue offers richer buffer policies; Erlang processes communicate by message passing with mailboxes. Go\u2019s channels are first-class values with direction types and a simple close protocol. The model is small, but close ownership and shutdown remain the programmer\u2019s responsibility.",retrieval:{prompt:"A producer closes a channel while two other goroutines are still sending on it. Explain the failure and the ownership rule that prevents it.",answer:"The next send panics with \u201Csend on closed channel.\u201D Only the sender may close, and with multiple senders no single sender can safely close until all sends are finished. The producer should coordinate the senders with a WaitGroup and close only after every sender has completed, or use a separate done channel for cancellation. The receiver should never close a channel it does not own.",hint:"Close is a statement by the party that controls future sends."},drill:["Send three values on a buffered channel, close, and range.","Use a receive-only parameter in a consumer function.","Reproduce a send-on-closed panic in a controlled example.","Replace a channel-based counter with a mutex and compare the code."],agenda:["Minutes 0\u201320: run the buffered example and trace the buffer state.","Minutes 20\u201345: write a producer that returns a receive-only channel and closes it.","Minutes 45\u201370: reproduce a deadlock and a send-on-closed panic; explain both.","Minutes 70\u201395: solve channel-sum and test empty and buffered inputs.","Minutes 95\u2013120: answer the retrieval prompt and design a shutdown protocol for a pipeline."],book:"chapter 8.4 and the channel section of Effective Go",checkpoint:l("Create a buffered channel of int with capacity 1, send 9, close it, and range to print 9.",`package main

import "fmt"

func main() {
    // TODO: Create a buffered channel of int with capacity 1, send 9, close it, and range to print 9.
    fmt.Println("TODO: finish the checkpoint")
}`,"9",["The buffer holds one value.","Close after sending so range terminates."],`package main

import "fmt"

func main() {
    ch := make(chan int, 1)
    ch <- 9
    close(ch)
    for value := range ch {
        fmt.Println(value)
    }
}`),problem:"god-channel-sum"}),c({id:"god-21-select",number:21,title:"Select, cancellation, and the fairness of waiting",summary:"Wait on several channel operations, use default for non-blocking checks, and make shutdown deterministic with done channels and contexts.",tags:["Select","Cancellation","Timeouts","Fairness"],objectives:["Use select to wait on multiple channel operations without polling.","Choose between default, done channels, and context cancellation.","Explain select fairness and avoid time-based flakiness in tests."],body:[e("`select` waits until one of several channel operations can proceed. A send case is ready when the channel has buffer space or a receiver; a receive case is ready when a value is available or the channel is closed. If several cases are ready, the runtime chooses one pseudo-randomly, so a select is not a priority order. A `default` case runs immediately when no other case is ready, which turns select into a non-blocking check. Without default, select blocks until something happens."),e("The common shutdown pattern is a done channel: close it to broadcast cancellation to every goroutine selecting on it. A closed channel is always ready to receive, so every waiter wakes. A context is a richer version of the same idea with deadlines, values, and propagation. Use context for request-scoped cancellation and deadlines; use a plain done channel for a local, one-shot signal. Do not send a value to a done channel to cancel; close it so all waiters see the signal."),n(String.raw`package main

import "fmt"

func main() {
    ready := make(chan int, 1)
    ready <- 7
    select {
    case value := <-ready:
        fmt.Println("received", value)
    default:
        fmt.Println("nothing ready")
    }

    empty := make(chan int)
    select {
    case value := <-empty:
        fmt.Println(value)
    default:
        fmt.Println("empty")
    }
}`,"The first select takes the ready value. The second channel is empty, so default runs immediately instead of blocking."),e("A timeout is a select case on a timer. `time.After` returns a channel that fires once; `context.WithTimeout` combines a deadline with cancellation and is usually better for request-scoped work because it propagates to callees. A timeout is not a guarantee that the work stopped; it only stops the waiter. If the operation has side effects, pass the context down so it can observe cancellation. A goroutine that keeps working after the waiter timed out is a leak or a duplicate write waiting to happen."),n(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    select {
    case <-ctx.Done():
        fmt.Println(ctx.Err())
    case value := <-make(chan int):
        fmt.Println(value)
    }
}`,"A canceled context closes Done, so the select takes that case immediately. Err reports context canceled."),e("A timer in a loop is a common source of leaks and missed ticks. `time.After(d)` allocates a timer that cannot be stopped; placing it inside a long-running loop creates a new timer on every iteration, and before Go 1.23 the channel was not collected until it fired. Prefer `time.NewTimer` with `Stop`, or `time.NewTicker` with `defer ticker.Stop()` for a repeating signal. Select on the ticker, the work channel, and a done channel so the loop has one exit. A ticker delivers at most one pending tick; if the consumer falls behind, ticks are dropped rather than queued."),n(String.raw`package main

import (
    "fmt"
    "time"
)

func main() {
    ticker := time.NewTicker(10 * time.Millisecond)
    defer ticker.Stop()
    deadline := time.After(35 * time.Millisecond)
    ticks := 0
    for {
        select {
        case <-ticker.C:
            ticks++
        case <-deadline:
            fmt.Println(ticks)
            return
        }
    }
}`,"A ticker supplies repeated events and a timer supplies the deadline. The loop has two exits, and Stop releases the ticker when main returns."),e("Select fairness matters for tests. If two channels are ready, either case can win; a test that assumes a particular winner is flaky. Make one channel ready and the other empty to force a branch, or use a deterministic signal such as a closed done channel. For load balancing, do not rely on select to distribute work evenly; use a queue or a worker pool. Select is a control-flow primitive, not a scheduler policy."),e("A select with no cases (`select {}`) blocks forever. A select with only a default is a no-op that can spin the CPU if placed in a loop. A nil channel case is never ready, which can disable a branch: `var ch chan int; select { case <-ch: ...; case <-done: ... }` waits only on done. These are useful in state machines, but they are also easy to misread. Prefer explicit booleans or separate functions when the cases change dynamically."),A(String.raw`package main

import "fmt"

func main() {
    values := make(chan int)
    close(values)
    values <- 1
    fmt.Println(<-values)
}`,"runtime panic: send on closed channel. Closing means \u201Cno more sends\u201D; a select cannot make a closed channel writable."),s("Prefer cancellation over timeouts in libraries","A library function should accept a context and let the caller choose the deadline. Hard-coding a timeout inside a library makes it impossible to use for a slower batch job and hides the policy from the caller. At an application boundary, choose a deadline from the request\u2019s service-level objective, pass it down, and handle `context.DeadlineExceeded` distinctly from `context.Canceled`. A timeout is a policy; cancellation is a mechanism.","note"),t("What happens when several select cases are ready?",["The first case always wins","One is chosen pseudo-randomly","All ready cases run","The program panics"],1,"Select chooses among ready cases pseudo-randomly to avoid starvation and priority assumptions."),t("What does a default case do?",["Waits forever","Runs immediately when no other case is ready","Cancels the select","Closes the channels"],1,"Default makes select non-blocking; it runs when no communication can proceed."),t("Why close a done channel instead of sending one value?",["Closing is faster","Closing wakes every receiver, broadcasting cancellation","Sending panics","Closing preserves the value"],1,"A closed channel is ready for every receiver, so all waiters observe the signal."),o("Deep Lab \xB7 Non-blocking check","Select on an empty int channel with a default that prints `empty`.",`package main

import "fmt"

func main() {
    // TODO: Select on an empty int channel with a default that prints 'empty'.
    fmt.Println("TODO: finish the lab")
}`,"empty",["The channel has no sender.","Default runs because the receive is not ready."],`package main

import "fmt"

func main() {
    ch := make(chan int)
    select {
    case value := <-ch:
        fmt.Println(value)
    default:
        fmt.Println("empty")
    }
}`)],underHood:"The runtime maintains wait queues for senders and receivers. A select builds a list of cases, checks readiness, and if none are ready, parks the goroutine on every case\u2019s queue. When one case becomes ready, the goroutine is woken and the other queue entries are removed. The random choice among ready cases uses a fast pseudorandom source. A closed channel is always ready, so a select on a closed done channel never blocks.",compare:"Rust\u2019s `select!` macro combines futures and supports biased or fair modes; JavaScript\u2019s `Promise.race` resolves the first settled promise but does not cancel the others; Erlang\u2019s `receive` scans a mailbox with pattern matching. Go\u2019s select is a low-level channel operation with no built-in priority. Fairness is intentionally unspecified, which keeps the runtime simple and forces designs not to depend on ordering.",retrieval:{prompt:"You need to wait for a result or a cancellation, but not forever. Write the shape of the select and explain what happens to the losing case.",answer:"Use `select { case result := <-results: ...; case <-ctx.Done(): return ctx.Err() }`. If the context is canceled first, the result case remains registered but the goroutine returns; the producer must also observe the same context or it may block forever trying to send. The losing case is not canceled automatically. Cancellation must be propagated to the work, not just to the waiter.",hint:"The select stops waiting; it does not stop the producer."},drill:["Write a non-blocking receive with default.","Write a done-channel shutdown and close it from another goroutine.","Use context.WithTimeout around a blocking operation and check the error.","Create two ready channels and observe different select winners across runs."],agenda:["Minutes 0\u201320: run the ready/default example and explain each branch.","Minutes 20\u201345: build a done-channel broadcast with two waiters.","Minutes 45\u201370: replace a polling loop with select and a context.","Minutes 70\u201395: solve select-first and test ready, empty, and closed cases.","Minutes 95\u2013120: answer the retrieval prompt and remove one time-based flaky test."],book:"chapter 8.7 and the context package documentation",checkpoint:l("Cancel a context, then select on Done and print its error.",`package main

import "fmt"

func main() {
    // TODO: Cancel a context, then select on Done and print its error.
    fmt.Println("TODO: finish the checkpoint")
}`,"context canceled",["cancel closes Done.","ctx.Err reports why the context ended."],`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    <-ctx.Done()
    fmt.Println(ctx.Err())
}`),problem:"god-select-first"}),c({id:"god-22-sync",number:22,title:"Mutexes, atomics, and the cost of sharing",summary:"Protect shared state with the smallest correct primitive, avoid copying locks, and know when atomic operations are enough.",tags:["Mutex","RWMutex","Atomics","Data races"],objectives:["Protect a shared invariant with a mutex and a clear critical section.","Choose between Mutex, RWMutex, and atomic operations.","Detect and reason about data races without relying on timing."],body:[e("A data race occurs when two goroutines access the same memory concurrently, at least one access is a write, and there is no synchronization. The result is undefined: the program may print a stale value, a torn value, or appear to work for months. The race detector (`go test -race`, `go run -race`) instruments memory accesses and reports conflicting pairs. It only sees races that occur during the run, so a clean run is evidence, not proof. Design synchronization into the ownership model rather than chasing symptoms."),e("`sync.Mutex` protects a critical section. Lock before reading or writing the shared invariant, unlock with `defer` when the section can return early, and keep the section small. A mutex protects data, not a function; every access to the protected fields must take the same lock. A common bug is to lock in the writer and forget the reader. Another is to copy a struct containing a mutex, which creates two independent locks guarding the same conceptual data. Keep the mutex unexported and the fields private."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    total := 0
    var wg sync.WaitGroup
    for i := 0; i < 100; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            mu.Lock()
            total++
            mu.Unlock()
        }()
    }
    wg.Wait()
    fmt.Println(total)
}`,"Every increment is inside the same critical section, so all 100 updates are visible and no increment is lost."),e("`sync.RWMutex` allows multiple readers or one writer. It helps when reads dominate and the critical section is long enough that contention matters. It is not automatically faster: it has more bookkeeping, and a writer can starve under a steady stream of readers (Go\u2019s implementation blocks new readers once a writer is waiting, which reduces but does not eliminate the trade-off). Start with Mutex; measure before adding RWMutex. A short read of a map may be cheaper under a plain mutex than under an RWMutex."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var once sync.Once
    var wg sync.WaitGroup
    for i := 0; i < 3; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            once.Do(func() {
                fmt.Println("initialized")
            })
        }()
    }
    wg.Wait()
}`,"sync.Once guarantees the function runs exactly once, even when several goroutines call Do concurrently. The other callers wait for it to finish."),e("Atomics are for simple, independent operations on a single word: counters, flags, and pointer swaps. `sync/atomic` provides typed functions such as `AddInt64`, `LoadInt64`, `CompareAndSwapInt64`, and `atomic.Pointer[T]`. An atomic does not protect a multi-field invariant. If two fields must change together, a mutex is the correct tool. Atomic operations are also not a memory barrier for unrelated data in the way beginners expect; the Go memory model defines their synchronization semantics, and complex lock-free designs need proof, not intuition."),e("Channels and mutexes solve different shapes. A channel transfers ownership of a value from one goroutine to another; a mutex lets several goroutines share a value under a protocol. A cache is usually a map plus a mutex; a pipeline is usually channels. A counter can be an atomic. Mixing all three in one type is a sign that the ownership model is unclear. Pick the primitive that matches the invariant, document the protocol, and keep the critical section visible."),A(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    mu.Unlock()
    fmt.Println("unlocked")
}`,"runtime panic: sync: unlock of unlocked mutex. A mutex is not a lock that can be released by a different owner; the unlock must match a successful lock in the same goroutine."),s("Never copy a lock","A `sync.Mutex` must not be copied after first use. Copying a struct that contains a mutex creates a second lock that does not exclude the first. Pass such a struct by pointer, keep it behind a constructor, and run `go vet` to catch obvious copies. The same applies to `sync.WaitGroup`, `sync.Once`, and `strings.Builder`. A `noCopy` marker helps tooling, but the design should make the address stable.","warn"),t("What is a data race?",["Two goroutines reading the same value","Concurrent access with a write and no synchronization","A goroutine that runs too long","A deadlock between two channels"],1,"A race requires concurrent access, at least one write, and no synchronization ordering the accesses."),t("When is an atomic sufficient?",["When several fields must change together","When updating one independent counter or flag","When protecting a map","When closing a channel"],1,"Atomics work for a single word or a single independent value. Multi-field invariants need a lock."),t("Why is RWMutex not always faster than Mutex?",["It forbids writes","It has more bookkeeping and contention trade-offs","It cannot be used with goroutines","It allocates on every read"],1,"RWMutex adds reader/writer accounting; for short critical sections a plain mutex may be cheaper."),o("Deep Lab \xB7 Atomic counter","Use sync/atomic to add 2 from three goroutines, wait, and print 6.",`package main

import (
    "fmt"
    "sync"
    "sync/atomic"
)

func main() {
    var total int64
    var wg sync.WaitGroup
    for i := 0; i < 3; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            // Add 2 atomically.
        }()
    }
    wg.Wait()
    fmt.Println(atomic.LoadInt64(&total))
}`,"6",["Use atomic.AddInt64(&total, 2).","Wait before loading the final value."],`package main

import (
    "fmt"
    "sync"
    "sync/atomic"
)

func main() {
    var total int64
    var wg sync.WaitGroup
    for i := 0; i < 3; i++ {
        wg.Add(1)
        go func() {
            defer wg.Done()
            atomic.AddInt64(&total, 2)
        }()
    }
    wg.Wait()
    fmt.Println(atomic.LoadInt64(&total))
}`,"The atomic add is a single indivisible operation, so no increment is lost. For a multi-field total, a mutex would be required instead.")],underHood:"A Mutex has a fast path using an atomic compare-and-swap and a slow path that parks the goroutine. Uncontended locks are cheap; contended locks involve the scheduler. RWMutex tracks reader count and a waiting writer. Atomics compile to CPU atomic instructions with memory ordering appropriate to the architecture. The race detector uses shadow memory and happens-before tracking; it reports a pair of conflicting accesses and the stacks that produced them.",compare:"Java\u2019s synchronized and java.util.concurrent provide reentrant locks and concurrent collections; Rust\u2019s Mutex<T> ties the lock to the data it protects; C++ offers atomics with explicit memory ordering. Go\u2019s Mutex is not tied to the data and is not reentrant, so the programmer must maintain the association. Atomics are available but low-level; channels offer a higher-level ownership transfer.",retrieval:{prompt:"A struct has two int fields that must always sum to 100. A goroutine updates both under a mutex, but readers read each field without the lock. Explain the race and the repair.",answer:"Each field write races with the unsynchronized reads, and a reader can observe one field updated and the other not, breaking the invariant. Every access to either field must use the same mutex, including reads. The repair is to lock around the pair of reads, or expose a method that returns both values under one lock. Atomics on each field would not preserve the pair invariant.",hint:"The invariant spans two words; one lock must cover both."},drill:["Run a shared counter without a lock under -race and read the report.","Fix it with a Mutex and keep the critical section minimal.","Replace the Mutex with an atomic and explain what changed.","Copy a struct containing a Mutex and observe go vet\u2019s warning."],agenda:["Minutes 0\u201320: run the mutex counter and trace the critical section.","Minutes 20\u201345: create a race, run -race, and map the report to the code.","Minutes 45\u201370: use sync.Once for initialization and explain the wait.","Minutes 70\u201395: solve transfer and choose the smallest correct primitive.","Minutes 95\u2013120: answer the retrieval prompt and review one type for copied locks."],book:"chapter 9.2\u20139.4, plus the sync and sync/atomic documentation",checkpoint:l("Use a mutex to add 3 to a shared counter from one goroutine, wait, and print 3.",`package main

import "fmt"

func main() {
    // TODO: Use a mutex to add 3 to a shared counter from one goroutine, wait, and print 3.
    fmt.Println("TODO: finish the checkpoint")
}`,"3",["Lock before the write.","Unlock after it, and wait before printing."],`package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    total := 0
    var wg sync.WaitGroup
    wg.Add(1)
    go func() {
        defer wg.Done()
        mu.Lock()
        total += 3
        mu.Unlock()
    }()
    wg.Wait()
    fmt.Println(total)
}`),problem:"god-transfer"}),c({id:"god-23-context",number:23,title:"Context is a request lifetime, not a bag of values",summary:"Propagate cancellation and deadlines through call chains, use values sparingly, and never store a context in a struct.",tags:["Context","Cancellation","Deadlines","Propagation"],objectives:["Pass context as the first parameter and honor cancellation in blocking work.","Use deadlines and values without turning context into global state.","Distinguish cancellation from deadline exceeded and propagate both."],body:[e("A context carries a deadline, a cancellation signal, and a small set of request-scoped values across API boundaries. It is created at the edge of a request and passed down through every function that may block. The convention is `func Do(ctx context.Context, ...)`: context first, named ctx, never stored in a struct. A context is a tree; canceling a parent cancels all its children. The `Done` channel closes when the context is canceled or its deadline passes, and `Err` explains why."),e("Always call the cancel function returned by `WithCancel`, `WithTimeout`, or `WithDeadline`, even if the operation succeeds. The cancel releases resources associated with the context. Use `defer cancel()` in the function that creates it. If the context is passed in from a caller, do not cancel it yourself; the caller owns its lifetime. A server should derive a request context and cancel it when the handler returns. A client should derive a context from the caller\u2019s context so cancellation propagates outward."),n(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    fmt.Println(ctx.Err())

    child, childCancel := context.WithCancel(ctx)
    defer childCancel()
    fmt.Println(child.Err())
}`,"Canceling the parent cancels the child. Err reports context canceled for both."),e("A deadline is a cancellation with a reason. `context.WithTimeout(parent, 2*time.Second)` creates a child that is canceled automatically at the deadline. `ctx.Err()` returns `context.DeadlineExceeded` for the timeout and `context.Canceled` for an explicit cancel. Handle them differently: a canceled request may be the client going away, while a deadline may indicate a slow dependency. Do not treat every context error as a 500; map cancellation to a client-visible 499-style response or no response, and deadline to a timeout status."),n(String.raw`package main

import (
    "context"
    "fmt"
)

type key struct{}

func main() {
    ctx := context.WithValue(context.Background(), key{}, "request-7")
    value, ok := ctx.Value(key{}).(string)
    fmt.Println(value, ok)
}`,"A private key type prevents collisions with other packages. The value is request-scoped data, not a configuration channel."),e("Context values are for request-scoped metadata that crosses API boundaries: a request ID, a trace span, an authenticated principal. They are not for optional parameters, database handles, loggers, or configuration. A value should be immutable, small, and safe to share. Use an unexported key type to avoid collisions; a string key from another package can be overwritten. Do not use context to avoid passing a dependency explicitly. If a function needs a store, pass the store; if it needs a request ID, context is reasonable."),e("Honoring cancellation requires checking it in long-running work. A loop should select on `ctx.Done()` or check `ctx.Err()` at safe boundaries. A blocking call should receive the context if the API supports it. A goroutine started by a request should receive the request context and stop when it is canceled. Ignoring the context and finishing the work anyway defeats the purpose: the caller has already given up, and the work may be wasted or cause a duplicate side effect."),e("Cancellation has a reason, and the reason can be richer than a sentinel. `context.WithCancelCause` records a cause that `context.Cause(ctx)` returns, while `ctx.Err()` remains `context.Canceled`. That lets a handler report \u201Cshutdown\u201D or \u201Csuperseded by a newer request\u201D without losing the standard cancellation contract. `context.AfterFunc` registers a function to run when a context is done and returns a stop function; it is useful for cleanup that must happen even when the caller never reaches the normal exit path. Both APIs keep context as a lifetime signal rather than a general event bus."),n(String.raw`package main

import (
    "context"
    "errors"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancelCause(context.Background())
    cancel(errors.New("superseded"))
    fmt.Println(ctx.Err())
    fmt.Println(context.Cause(ctx))
}`,"Err reports the standard cancellation value; Cause preserves the application reason. The two answer different questions."),n(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    done := make(chan struct{})
    stop := context.AfterFunc(ctx, func() { close(done) })
    cancel()
    <-done
    fmt.Println(stop())
}`,"AfterFunc runs the cleanup when the context ends. stop returns false when the function has already run, which makes shutdown coordination explicit."),e("A server has two different stopping tools. `Shutdown` stops accepting new connections and waits for active handlers, bounded by the context you pass. `Close` immediately closes listeners and connections, including active ones. Use Shutdown for a normal deploy or SIGTERM, and Close only for a hard deadline or a test cleanup. `http.Server.BaseContext` supplies the parent context for every request, which is where a process-wide cancellation signal can enter. Background workers should receive a context derived from the same root, not from an individual request, so they drain or stop in the same lifecycle."),t("What does context.Cause add to ctx.Err()?",["A stack trace","The application-specific reason passed to WithCancelCause","A new deadline","A copy of the parent context"],1,"Err remains Canceled; Cause returns the first non-nil cause recorded for the cancellation."),d(String.raw`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel()
    defer cancel()
    fmt.Println(ctx)
}`,"compile error: not enough arguments in call to context.WithCancel. It needs a parent context; Background or TODO is the root."),s("Never store a context in a struct","A context describes one call\u2019s lifetime. Storing it in a long-lived struct makes the lifetime ambiguous and encourages using a canceled context after the request ends. Pass it to each method that needs it. The same rule applies to `context.Context` fields in configuration objects and clients: keep the context at the call site, not in the object. A constructor may accept a context for one-time setup, but it should not retain it.","warn"),t("Where should context be placed in a function signature?",["Last parameter","First parameter, named ctx","Inside a struct","As a global variable"],1,"Context is conventionally the first parameter so it is visible at every call site and can be threaded through the chain."),t("What does context.DeadlineExceeded mean?",["The caller canceled explicitly","The deadline passed","The context has no value","The goroutine panicked"],1,"DeadlineExceeded is the error for an expired deadline; Canceled is an explicit cancellation."),t("When is context.WithValue appropriate?",["For database connections","For request-scoped metadata with a private key","For optional function arguments","For global configuration"],1,"Values are for small request-scoped metadata, not dependencies or configuration."),o("Deep Lab \xB7 Cancel and observe","Create a cancelable context, cancel it, wait for Done, and print its error.",`package main

import "fmt"

func main() {
    // TODO: Create a cancelable context, cancel it, wait for Done, and print its error.
    fmt.Println("TODO: finish the lab")
}`,"context canceled",["Call cancel before reading Err.","ctx.Err() is available after Done is closed."],`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    <-ctx.Done()
    fmt.Println(ctx.Err())
}`,"Cancellation closes Done and records the reason. Every child context derived from this one is canceled too.")],underHood:"A context is an immutable node in a tree. Cancel creates a child with a done channel and a list of children; canceling walks the tree and closes each done channel once. WithTimeout uses a timer that calls cancel. Value lookup walks up the parent chain until it finds the key. A context with no deadline or cancellation is never done. The `Done` channel may be nil for Background and TODO, which is why selecting on it in a loop requires care.",compare:"Java uses thread interruption and executor shutdown; Rust\u2019s tokio uses cancellation tokens and dropping futures; Python\u2019s asyncio uses tasks and cancellation. Go\u2019s context is explicit and passed through every call, which makes propagation visible but verbose. The discipline is strict: first parameter, no struct storage, always cancel.",retrieval:{prompt:"A handler creates a context with a 2-second timeout, calls a database query, and returns when the query finishes in 500 ms. What must it do with the cancel function, and why?",answer:"It must call cancel (usually `defer cancel()`) even though the query succeeded. The cancel releases the timer and any child-context resources immediately instead of waiting for the deadline. Not calling it leaks resources until the deadline and can keep the context tree alive. The defer should be placed immediately after WithTimeout, before the query.",hint:"The timer and child registration outlive a successful call unless canceled."},drill:["Create a child context and cancel the parent; observe the child\u2019s Err.","Use WithTimeout around a channel receive and handle DeadlineExceeded.","Store a request ID under a private key and retrieve it with a type assertion.","Remove a context field from a struct and pass it as a parameter instead."],agenda:["Minutes 0\u201320: run the parent/child cancellation example.","Minutes 20\u201345: build a timeout around a blocking receive and compare error values.","Minutes 45\u201370: use a private context key for a request ID.","Minutes 70\u201395: solve deadline-class and test canceled, expired, and live contexts.","Minutes 95\u2013120: answer the retrieval prompt and audit one API for context misuse."],book:"chapter 8.9 and the context package documentation; read \u201CGo Concurrency Patterns: Context\u201D",checkpoint:l("Create a cancelable context, cancel it, and print `context canceled`.",`package main

import "fmt"

func main() {
    // TODO: Create a cancelable context, cancel it, and print 'context canceled'.
    fmt.Println("TODO: finish the checkpoint")
}`,"context canceled",["cancel records the cancellation reason.","Err returns it immediately after cancel."],`package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    cancel()
    fmt.Println(ctx.Err())
}`),problem:"god-deadline-class"}),c({id:"god-24-concurrency-patterns",number:24,title:"Pipelines, fan-out, and bounded work",summary:"Compose stages with channels, bound concurrency, propagate errors and cancellation, and shut a pipeline down without leaks.",tags:["Pipelines","Worker pools","Fan-in","Backpressure"],objectives:["Build a pipeline whose stages own their channels and close them on completion.","Bound concurrency with a worker pool and preserve result ordering when needed.","Propagate cancellation and errors through a multi-stage design."],body:[e("A pipeline is a sequence of stages connected by channels. Each stage receives values, transforms them, and sends results. The producer owns the input channel and closes it; each stage owns its output channel and closes it when its input is exhausted. A stage should not close a channel it does not own. This ownership rule makes shutdown compositional: closing the source eventually closes every downstream channel, and a range loop terminates naturally. Cancellation adds a done channel or context so a stage can stop early without draining everything."),e("Fan-out runs several workers on the same input; fan-in merges several outputs into one. Fan-out increases throughput when the work is CPU-heavy or I/O-bound and the input can be partitioned. Fan-in needs a WaitGroup to close the merged channel after all producers finish. Preserve ordering only if the contract requires it; otherwise let results arrive as they finish. If ordering matters, attach an index and reorder at the end, or use one worker. Concurrency should be a performance decision, not an assumption about correctness."),n(String.raw`package main

import "fmt"

func generate(limit int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for i := 1; i <= limit; i++ {
            out <- i
        }
    }()
    return out
}

func square(in <-chan int) <-chan int {
    out := make(chan int)
    go func() {
        defer close(out)
        for value := range in {
            out <- value * value
        }
    }()
    return out
}

func main() {
    total := 0
    for value := range square(generate(4)) {
        total += value
    }
    fmt.Println(total)
}`,"Each stage owns its output and closes it. The final range terminates when square closes its channel."),e("A worker pool bounds the number of goroutines doing expensive work. Create a fixed number of workers, feed them from a jobs channel, and collect results on a results channel. Close jobs when no more work will be sent; workers exit when jobs is closed; a WaitGroup closes results after the last worker exits. This is fan-out plus fan-in. The pool size should come from a measured resource budget (CPU cores, database connections, memory), not from \u201Cmore is faster.\u201D An unbounded pool is a denial-of-service waiting to happen."),n(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    jobs := make(chan int)
    results := make(chan int)
    var workers sync.WaitGroup

    for i := 0; i < 3; i++ {
        workers.Add(1)
        go func() {
            defer workers.Done()
            for job := range jobs {
                results <- job * 2
            }
        }()
    }

    go func() {
        for i := 1; i <= 4; i++ {
            jobs <- i
        }
        close(jobs)
    }()

    go func() {
        workers.Wait()
        close(results)
    }()

    total := 0
    for value := range results {
        total += value
    }
    fmt.Println(total)
}`,"Three workers consume jobs; a separate goroutine closes results after all workers exit. The total is 2+4+6+8 = 20."),e("Backpressure is the signal that a consumer is slower than a producer. An unbuffered channel applies it immediately: the producer blocks until the consumer is ready. A buffered channel absorbs bursts but eventually fills. If the producer must never block, it needs a bounded queue with a drop policy, which is a different product decision. Do not solve backpressure by making the buffer enormous; that converts a latency problem into a memory problem. Measure queue depth and time spent blocked."),e("Errors in a pipeline need a plan. A stage can send a result struct containing value and error, send errors on a separate channel, or cancel the whole pipeline and return the first error. The first is easiest to reason about for per-item failures; the second keeps the value channel clean; the third is appropriate when any failure invalidates the whole batch. Whichever you choose, ensure every channel has an owner that closes it and every goroutine has an exit. A pipeline that leaks one goroutine per request is worse than a slower synchronous version."),d(String.raw`package main

import (
    "fmt"
    "sync"
)

func main() {
    var wg sync.WaitGroup
    wg.Wait(1)
    fmt.Println("done")
}`,"compile error: too many arguments in call to wg.Wait. Wait takes no arguments; Add and Done manage the count."),s("Close the source, not every stage","If each stage closes its own output when its input closes, closing the source is enough to shut the whole pipeline down. Do not have a downstream stage close an upstream channel. If a stage returns early because of cancellation, it must still arrange for its input to be drained or for the producer to be canceled; otherwise the producer can block forever on a send nobody will receive.","note"),t("Who should close a pipeline stage\u2019s output channel?",["The consumer","The stage that owns and writes it","The first stage only","A global cleanup goroutine"],1,"The writer owns the channel and closes it when it will write no more; consumers range and exit."),t("Why bound a worker pool?",["To make channels faster","To limit resource use and avoid unbounded concurrency","To preserve order automatically","To avoid using a WaitGroup"],1,"A fixed pool caps concurrent work; unbounded goroutines can exhaust CPU, memory, or connections."),t("What is backpressure?",["A channel buffer overflow","A signal that the consumer is slower than the producer","A deadlock in select","A runtime panic"],1,"Blocking or queue limits tell the producer to slow down; ignoring it turns latency into memory growth."),o("Deep Lab \xB7 Fan in two channels","Send 1 on one channel and 2 on another, then select/receive both and print their sum.",`package main

import "fmt"

func main() {
    // TODO: Send 1 on one channel and 2 on another, then select/receive both and print their sum.
    fmt.Println("TODO: finish the lab")
}`,"3",["Receive from a and b separately.","Add the two values."],`package main

import "fmt"

func main() {
    a := make(chan int, 1)
    b := make(chan int, 1)
    a <- 1
    b <- 2
    fmt.Println(<-a + <-b)
}`,"Two independent sources can be merged by receiving from each and combining. A real fan-in uses a goroutine per source and a WaitGroup to close the merged channel.")],underHood:"Each channel send and receive is a synchronization point. A pipeline\u2019s throughput is limited by its slowest stage and by the buffer between stages. The scheduler may run stages on different threads, so shared state must be synchronized even if the stages look sequential. A blocked send parks the goroutine, so a bounded pool can have many queued goroutines waiting for a turn. The race detector is essential when stages share a cache or a result slice.",compare:"Unix pipes are byte streams with backpressure from the OS; Java\u2019s ForkJoinPool and Rust\u2019s rayon express data parallelism; Erlang builds supervision trees around processes. Go\u2019s pipelines use typed channels and explicit ownership, which makes shutdown visible but manual. There is no built-in supervisor; you build the lifecycle with close, WaitGroup, and context.",retrieval:{prompt:"A pipeline has a generator, three workers, and a collector. Where do you close jobs and results, and what breaks if you close results in the collector?",answer:"The producer closes jobs after sending all work. A separate goroutine waits for all workers to finish and then closes results. If the collector closes results, a worker may still send on it and panic with send on closed channel. The collector should only receive until results is closed. Ownership follows the writer, and the WaitGroup is what makes the closing safe.",hint:"Who writes the channel, and who knows when all writers are done?"},drill:["Build a two-stage pipeline and close the source to terminate it.","Add a worker pool with a fixed size and collect results.","Introduce an error result and decide whether to cancel the batch.","Run the worker pool under -race with a shared cache."],agenda:["Minutes 0\u201320: run the generate/square pipeline and trace channel ownership.","Minutes 20\u201345: add a worker pool and collect partial results.","Minutes 45\u201370: add cancellation and verify no goroutine is left sending.","Minutes 70\u201395: solve pipeline-sum and test an empty pipeline and a single stage.","Minutes 95\u2013120: answer the retrieval prompt and sketch a shutdown protocol for a real service."],book:"chapter 8.5\u20138.8 and the Go blog series on concurrency patterns",checkpoint:l("Make a source channel with 1 and 2, sum it in a range loop, and print 3.",`package main

import "fmt"

func main() {
    // TODO: Make a source channel with 1 and 2, sum it in a range loop, and print 3.
    fmt.Println("TODO: finish the checkpoint")
}`,"3",["Close the channel after sending both values.","Range until the channel is drained."],`package main

import "fmt"

func main() {
    ch := make(chan int, 2)
    ch <- 1
    ch <- 2
    close(ch)
    total := 0
    for value := range ch {
        total += value
    }
    fmt.Println(total)
}`),problem:"god-pipeline-sum"})];var V=[c({id:"god-25-io",number:25,title:"I/O is an interface, not a file",summary:"Compose readers and writers, stream instead of buffering, handle short reads and errors, and close what you open.",tags:["I/O","Readers","Writers","Streaming","bufio"],objectives:["Compose io.Reader, io.Writer, and io.Closer into small pipelines.","Use io.Copy, bufio.Scanner, and limited readers without buffering everything.","Handle partial reads, EOF, and close errors deliberately."],body:[e("`io.Reader` is one method: `Read(p []byte) (n int, err error)`. It fills up to len(p) bytes and reports how many it wrote. A short read is normal; the caller must loop or use a helper such as `io.ReadAll`, `io.Copy`, or `bufio.Scanner`. `io.Writer` is the mirror: it consumes p and reports how many bytes it accepted. `io.Closer` releases a resource. These three interfaces compose because they are tiny. A function that accepts `io.Reader` can read from a file, a network connection, a string, or a test fixture without knowing which."),e("Prefer streaming to buffering. `io.Copy(dst, src)` moves data in chunks without loading the whole source; `io.ReadAll` is convenient but allocates the entire input. For line-oriented text, `bufio.Scanner` provides a `Scan`/`Text` loop with a maximum token size (64 KiB by default). For larger lines, use `bufio.Reader.ReadString` or a custom split function. Always check `scanner.Err()` after the loop: a scan can stop because of an I/O error, not only because the input ended."),n(String.raw`package main

import (
    "fmt"
    "io"
    "strings"
)

func main() {
    source := strings.NewReader("go deep")
    var target strings.Builder
    n, err := io.Copy(&target, source)
    fmt.Println(n, err)
    fmt.Println(target.String())
}`,"io.Copy moves bytes in chunks and returns the count. strings.Builder is a Writer, so the same helper works for files and network connections."),e("An `io.Reader` may return data and an error in the same call. Process the data before handling the error. `io.EOF` signals the end of input; it is not a failure in most contexts. A reader that returns `0, nil` repeatedly can spin a naive loop, so use the standard helpers or handle it explicitly. A writer may accept fewer bytes than requested; `io.Copy` and `bufio.Writer` handle that, but a custom loop must check n and err. Ignoring these details produces truncated files and mysterious protocol bugs."),n(String.raw`package main

import (
    "bufio"
    "fmt"
    "strings"
)

func main() {
    scanner := bufio.NewScanner(strings.NewReader("alpha\nbeta\n"))
    count := 0
    for scanner.Scan() {
        count++
        fmt.Println(scanner.Text())
    }
    if err := scanner.Err(); err != nil {
        fmt.Println("error:", err)
    }
    fmt.Println("lines:", count)
}`,"Scan advances line by line. The final empty line is not returned; Err is checked after the loop."),e("Close what you open, and decide what to do with the close error. For a read-only file, a close error is often ignorable; for a writable file, a close error can mean buffered data was not flushed, which is a real failure. The pattern is `defer func(){ if err := f.Close(); err != nil && resultErr == nil { resultErr = err } }()` in a function with a named error result, or an explicit close after the final write. Do not defer a close inside a long loop; wrap the per-iteration work in a function so the resource is released promptly."),e("Layering is the design tool. A file is a Reader; a gzip reader wraps another Reader; a bufio.Scanner wraps a Reader; a JSON decoder wraps a Reader. Each layer adds one behavior and can be tested independently. A function that takes a Reader and a Writer is easy to test with strings and bytes. A function that takes a filename is harder to test and couples the logic to the filesystem. Push file opening to the outermost layer and keep the core streaming logic pure."),e("The io package is a toolbox of small adapters. `io.ReadFull` insists on filling the buffer and reports `ErrUnexpectedEOF` when the stream ends early, which is exactly right for a fixed header. `io.LimitReader` caps how many bytes a decoder may consume, protecting memory and protocol framing. `io.MultiReader` concatenates streams, `io.TeeReader` copies what it reads into a second writer, and `io.NewSectionReader` exposes a bounded window over a larger ReaderAt. Learn the adapter that expresses the contract instead of writing another manual loop."),n(String.raw`package main

import (
    "errors"
    "fmt"
    "io"
    "strings"
)

func main() {
    buffer := make([]byte, 4)
    n, err := io.ReadFull(strings.NewReader("go"), buffer)
    fmt.Println(n, err)
    fmt.Println(errors.Is(err, io.ErrUnexpectedEOF))
}`,"ReadFull fills the request or explains why it cannot. A short stream is an unexpected EOF, not a successful read of two bytes."),n(String.raw`package main

import (
    "fmt"
    "io"
    "strings"
)

func main() {
    var copyOfStream strings.Builder
    reader := io.TeeReader(strings.NewReader("payload"), &copyOfStream)
    data, _ := io.ReadAll(reader)
    fmt.Println(string(data))
    fmt.Println(copyOfStream.String())
}`,"TeeReader observes bytes as the consumer reads them. It is useful for checksums, logging, and debugging without a second read of the source."),e("A buffered writer changes when errors appear. `bufio.Writer` holds bytes in memory and flushes them in chunks; a write may succeed into the buffer even though the underlying file later rejects the flush. Always call Flush and check its error before declaring success, especially before closing a writable file. A deferred Close without a Flush can lose the final buffer. The same reasoning applies to gzip.Writer and other layered writers: close the outer layer first, propagate its error, and only then close the resource beneath it."),t("Which helper should read a fixed-size protocol header and reject a short stream?",["io.ReadAll","io.ReadFull","bufio.Scanner","fmt.Fscan"],1,"ReadFull fills the buffer or returns an error, including ErrUnexpectedEOF for a short stream."),d(String.raw`package main

import (
    "fmt"
    "io"
    "os"
)

func main() {
    n, err := io.Copy(os.Stdout, "not a reader")
    fmt.Println(n, err)
}`,'compile error: cannot use "not a reader" (untyped string constant) as io.Reader value. Wrap it in strings.NewReader for an in-memory source.'),s("Scanner has a token limit","The default maximum token size for bufio.Scanner is 64 KiB. A long JSON line or a minified file can exceed it, and Scan returns false with ErrTooLong. Increase the buffer with Scanner.Buffer before scanning, or use bufio.Reader.ReadString for delimiters without a fixed token limit. Do not silently ignore scanner.Err(); the limit failure is exactly the kind of bug that only appears on production data.","warn"),t("What does a short read mean?",["The input is corrupt","Fewer bytes than the buffer were available; the caller should continue","The reader is closed","The writer failed"],1,"A Reader may return fewer bytes than requested; helpers loop until EOF or an error."),t("Why check scanner.Err after the loop?",["Scan always returns nil","The loop can stop on an I/O error, not just EOF","It resets the scanner","It closes the file"],1,"Scan returns false at EOF or on error; Err distinguishes the two."),t("When is io.ReadAll a poor choice?",["For small configuration files","For untrusted or very large streams","For strings","For tests"],1,"ReadAll buffers the entire input; a large or unbounded stream can exhaust memory."),o("Deep Lab \xB7 Count copied bytes",'Copy `"gopher"` from a strings.Reader to io.Discard and print the byte count.',`package main

import "fmt"

func main() {
    // TODO: Copy '"gopher"' from a strings.Reader to io.Discard and print the byte count.
    fmt.Println("TODO: finish the lab")
}`,"6",['Use strings.NewReader("gopher").',"io.Copy returns the number of bytes written."],`package main

import (
    "fmt"
    "io"
    "strings"
)

func main() {
    n, _ := io.Copy(io.Discard, strings.NewReader("gopher"))
    fmt.Println(n)
}`,"io.Discard accepts and discards bytes. Copy still reports the count, so it is useful for measuring a stream without storing it.")],underHood:"A Reader is an interface value with a dynamic type; each Read call dispatches to the concrete implementation. `io.Copy` uses a 32 KiB buffer by default and checks for WriterTo/ReaderFrom optimizations. bufio.Scanner allocates a token buffer and grows it up to the configured maximum. Files, pipes, and sockets are file descriptors on Unix and handles on Windows; the runtime integrates them with the network poller where possible. EOF is a sentinel error compared with `==`, not a message.",compare:"Java uses InputStream/OutputStream hierarchies with checked exceptions; Python uses file-like objects with read/write; Rust uses the Read/Write traits and explicit error handling. Go\u2019s interfaces are tiny and structural, so any type with a Read method can be a source. The cost is that callers must handle short reads and errors explicitly.",retrieval:{prompt:"You need to parse a 2 GB JSON-lines file without loading it into memory. Describe the layers you would compose and where errors are checked.",answer:"Open the file, wrap it in a bufio.Scanner (or bufio.Reader for very long lines), and decode each line with json.Unmarshal or a json.Decoder. Check scanner.Err after the loop, check each decode error with the line number, and close the file with a deferred close that reports a close error. The layers are file -> buffered line reader -> per-line decoder; memory stays bounded by one line plus the decoded value.",hint:"Stream line by line; never ReadAll the whole file."},drill:["Copy a string through io.Copy into a strings.Builder.","Scan three lines and check Scanner.Err.","Set a scanner buffer larger than 64 KiB and read a long line.","Wrap a reader in a limited reader and observe EOF at the limit."],agenda:["Minutes 0\u201320: run the io.Copy example and trace the chunking.","Minutes 20\u201345: build a line scanner and handle an overlong token.","Minutes 45\u201370: compose gzip or JSON around a Reader in a toy pipeline.","Minutes 70\u201395: solve line-count and test an empty stream and no trailing newline.","Minutes 95\u2013120: answer the retrieval prompt and design a streaming import path."],book:"chapter 7.6 and the io, bufio, and os package documentation",checkpoint:l('Read `"go"` with a strings.Reader into a 2-byte buffer and print what was read.',`package main

import "fmt"

func main() {
    // TODO: Read '"go"' with a strings.Reader into a 2-byte buffer and print what was read.
    fmt.Println("TODO: finish the checkpoint")
}`,"2 go",["Read fills the buffer.","Print the count and the used prefix."],`package main

import (
    "fmt"
    "strings"
)

func main() {
    reader := strings.NewReader("go")
    buffer := make([]byte, 2)
    n, _ := reader.Read(buffer)
    fmt.Println(n, string(buffer[:n]))
}`),problem:"god-line-count"}),c({id:"god-26-http",number:26,title:"HTTP is a boundary you can test",summary:"Build handlers around explicit dependencies, test them with httptest, and treat requests, responses, and timeouts as contracts.",tags:["HTTP","Handlers","httptest","Timeouts"],objectives:["Write an http.Handler with explicit dependencies and status codes.","Test handlers with httptest without opening a real port.","Set client and server timeouts and handle request cancellation."],body:[e("An HTTP handler is a function from a request to a response. `http.HandlerFunc` adapts a function; `http.ServeMux` routes by path. Keep the handler thin: decode and validate input, call a service, map the result to a status and body, and log at the boundary. The service should not know about `http.ResponseWriter`. This separation makes the service testable and lets the same logic serve a CLI or a queue consumer. A handler that queries a database directly couples transport, policy, and storage in one function."),e("`httptest.NewRecorder` captures a response without a network. Call the handler with a request built by `httptest.NewRequest`, then assert the status code, content type, and body. This is a unit test of the HTTP contract. `httptest.NewServer` starts a real local server for client tests. Use the recorder for handlers and the server for client behavior, redirects, and middleware. Both are fast enough for the normal test loop; neither replaces a production-like integration test for TLS, proxies, or real databases."),n(String.raw`package main

import (
    "fmt"
    "net/http"
    "net/http/httptest"
)

func hello(w http.ResponseWriter, r *http.Request) {
    w.Header().Set("Content-Type", "text/plain")
    fmt.Fprintln(w, "hello")
}

func main() {
    request := httptest.NewRequest(http.MethodGet, "/hello", nil)
    recorder := httptest.NewRecorder()
    hello(recorder, request)
    fmt.Println(recorder.Code)
    fmt.Print(recorder.Body.String())
}`,"The recorder captures the status and body exactly as a client would see them, without opening a port."),e("Status codes are part of the contract. 200 for success, 201 for created, 204 for no content, 400 for malformed input, 401 for unauthenticated, 403 for unauthorized, 404 for missing, 409 for conflict, 422 for semantically invalid, 429 for rate limiting, and 500 for an unexpected server failure. Do not return 200 with an error string in the body; clients and proxies rely on status. Do not leak internal error text to clients. Set `Content-Type` explicitly, and write the status before the body. Once the body is written, the status cannot be changed."),n(String.raw`package main

import (
    "fmt"
    "io"
    "net/http"
    "net/http/httptest"
)

func main() {
    server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        fmt.Fprint(w, "pong")
    }))
    defer server.Close()

    response, err := server.Client().Get(server.URL)
    if err != nil {
        panic(err)
    }
    defer response.Body.Close()
    body, _ := io.ReadAll(response.Body)
    fmt.Println(response.StatusCode, string(body))
}`,"httptest.NewServer gives the client a real URL and a real transport. Close the server and the response body."),e("Timeouts are not optional. An `http.Server` with no read/write/idle timeouts can be held open by a slow client. Set `ReadHeaderTimeout`, `ReadTimeout`, `WriteTimeout`, and `IdleTimeout` from the service\u2019s latency budget. An `http.Client` with no timeout can hang forever; use a context deadline per request and a client timeout as a backstop. A timeout is a policy, and different endpoints may need different policies. Record the budget and test the cancellation path."),e("Middleware composes behavior around a handler: logging, recovery, authentication, request IDs, rate limiting. The shape is `func(next http.Handler) http.Handler`. Keep middleware order explicit, because it determines what sees what. A recovery middleware should log the stack and return 500; an auth middleware should reject before the handler runs; a request-ID middleware should put the ID in the context and response header. Middleware is not a place to hide business logic; it is a place for cross-cutting transport concerns."),d(String.raw`package main

import (
    "fmt"
    "net/http"
)

func main() {
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        w.Write("hello")
    })
}`,'compile error: cannot use "hello" (untyped string constant) as []byte value in argument to w.Write. ResponseWriter.Write takes bytes; use fmt.Fprint for a string body.'),s("Never trust the request body size","Use `http.MaxBytesReader` or an `io.LimitReader` before decoding a request body. JSON decoding into a struct still allocates based on the input, and an unbounded body can exhaust memory. Set a limit appropriate to the endpoint, return 413 when it is exceeded, and close the body. The same rule applies to multipart forms and file uploads; a length header is a hint, not a guarantee.","warn"),t("What does httptest.NewRecorder capture?",["A real network connection","The status, headers, and body written by a handler","Only the request","The server logs"],1,"The recorder implements ResponseWriter and records the response for assertions without a port."),t("Which status is appropriate for malformed JSON?",["200","400","404","500"],1,"Malformed client input is a bad request. 500 is for unexpected server failures."),t("Why set http.Server timeouts?",["To make handlers faster","To bound slow or idle clients and protect resources","To enable TLS","To route requests"],1,"Timeouts prevent a client from holding connections and goroutines indefinitely."),o("Deep Lab \xB7 A 201 handler","Write a handler that sets status 201 and body `created`; call it with httptest and print the status and body.",`package main

import (
    "fmt"
    "net/http"
    "net/http/httptest"
)

func create(w http.ResponseWriter, r *http.Request) {
    // Status 201 and body "created".
}

func main() {
    recorder := httptest.NewRecorder()
    create(recorder, httptest.NewRequest(http.MethodPost, "/items", nil))
    fmt.Println(recorder.Code)
    fmt.Print(recorder.Body.String())
}`,`201
created`,["Call w.WriteHeader(http.StatusCreated) before writing.","Use fmt.Fprint for the body."],`package main

import (
    "fmt"
    "net/http"
    "net/http/httptest"
)

func create(w http.ResponseWriter, r *http.Request) {
    w.WriteHeader(http.StatusCreated)
    fmt.Fprint(w, "created")
}

func main() {
    recorder := httptest.NewRecorder()
    create(recorder, httptest.NewRequest(http.MethodPost, "/items", nil))
    fmt.Println(recorder.Code)
    fmt.Print(recorder.Body.String())
}`,"The status is written before the body. NewRecorder shows the exact contract a client would receive.")],underHood:"net/http parses requests into a Request with a body reader, headers, and a context. The server runs each connection in a goroutine and each request in the same goroutine by default. ResponseWriter buffers headers until the first body write or WriteHeader; after that, the status is fixed. The client reuses connections through a Transport with its own connection pool and timeouts. httptest.NewServer uses a real listener on the loopback interface and a real client.",compare:"Express and Flask use middleware chains and mutable request/response objects; Axum and Actix use typed extractors and responses; Go uses the small Handler interface and explicit ResponseWriter. Go\u2019s standard library is production-capable, but it leaves routing, validation, and serialization patterns to you. The explicitness makes the HTTP boundary easy to test and hard to hide.",retrieval:{prompt:"A handler writes an error message and then calls WriteHeader(500). What does the client see, and how do you fix the code?",answer:"The first write sends an implicit 200 status, so the later WriteHeader(500) is ignored and the client sees 200 with the error body. Write the status before any body bytes, or buffer the body and write it after deciding the status. The fix is to validate and choose the status first, then call WriteHeader, then write the body.",hint:"The first body write commits the status line."},drill:["Test a handler with httptest.NewRecorder and assert status, content type, and body.","Start an httptest server and call it with a client.","Add a middleware that sets a request ID header.","Set server timeouts and a client context deadline."],agenda:["Minutes 0\u201320: run the recorder example and inspect the response fields.","Minutes 20\u201345: build a JSON handler with validation and correct status codes.","Minutes 45\u201370: test a client against httptest.NewServer and close resources.","Minutes 70\u201395: solve status-class and map categories to codes.","Minutes 95\u2013120: answer the retrieval prompt and add one timeout to a server config."],book:"chapter 1.7 and the net/http documentation; read \u201CWriting Web Applications\u201D",checkpoint:l("Return status 204 with no body from a handler and print the recorder code.",`package main

import "fmt"

func main() {
    // TODO: Return status 204 with no body from a handler and print the recorder code.
    fmt.Println("TODO: finish the checkpoint")
}`,"204",["Use http.StatusNoContent.","No body is written."],`package main

import (
    "fmt"
    "net/http"
    "net/http/httptest"
)

func noContent(w http.ResponseWriter, r *http.Request) {
    w.WriteHeader(http.StatusNoContent)
}

func main() {
    recorder := httptest.NewRecorder()
    noContent(recorder, httptest.NewRequest(http.MethodDelete, "/items/1", nil))
    fmt.Println(recorder.Code)
}`),problem:"god-status-class"}),c({id:"god-27-sql",number:27,title:"SQL, scanning, and the shape of a transaction",summary:"Use database/sql with context, bound parameters, explicit nulls, and transactions whose boundaries match the business invariant.",tags:["SQL","database/sql","Transactions","Nulls"],objectives:["Write parameterized queries and explain why string interpolation is unsafe.","Scan rows into domain values, including NULL and numeric types.","Choose transaction boundaries from the invariant, not the call stack."],body:[e("`database/sql` is a generic interface over drivers. `sql.Open` returns a pool, not a single connection; it does not connect until the first query. Use `db.QueryContext`, `ExecContext`, and `QueryRowContext` so cancellation and deadlines propagate. Always pass arguments separately from the SQL text: `WHERE id = ?` with `id` as an argument. The driver escapes the value. String concatenation is SQL injection, even when the value \u201Clooks numeric.\u201D A placeholder is a value, not a table or column identifier; those must be chosen from an allowlist."),e("`Query` returns rows that must be closed. `QueryRow` returns at most one row and defers the error to `Scan`. Always check `rows.Err()` after the loop; a network failure can occur mid-iteration. `Scan` converts driver values into Go types, but NULL needs a nullable target: `sql.NullString`, `sql.NullInt64`, `sql.NullTime`, or a pointer. Scanning NULL into a plain string returns an error. Choose the representation based on whether absence is meaningful in the domain."),n(String.raw`package main

import "fmt"

func userQuery(id int) (string, []any) {
    return "SELECT id, name FROM users WHERE id = ?", []any{id}
}

func main() {
    query, args := userQuery(7)
    fmt.Println(query)
    fmt.Println(args[0])
}`,"The value is passed separately. The driver sends it as data, not as SQL syntax."),e("A transaction groups statements that must succeed or fail together. `BeginTx` with a context, `defer rollback` (ignored after commit), and commit explicitly. The boundary should match the invariant: transferring money debits and credits in one transaction; creating a user and sending a welcome email should not hold a transaction open across the email. Keep transactions short to reduce lock contention, and never do network I/O inside one unless the design truly requires it."),n(String.raw`package main

import (
    "database/sql"
    "fmt"
)

func scanName(rows *sql.Rows) (string, error) {
    var name sql.NullString
    if err := rows.Scan(&name); err != nil {
        return "", err
    }
    if !name.Valid {
        return "anonymous", nil
    }
    return name.String, nil
}

func main() {
    fmt.Println("scan with sql.NullString")
    fmt.Println(scanName != nil)
}`,"A nullable column needs a nullable target. The domain can then decide whether NULL means \u201Canonymous,\u201D \u201Cunknown,\u201D or an error."),e("Connection pools have limits. `SetMaxOpenConns`, `SetMaxIdleConns`, and `SetConnMaxLifetime` are part of the production contract. Too many open connections can overwhelm a database; too few can queue requests. A long-lived transaction holds a connection and can starve the pool. Context cancellation should release the query, but the driver and database must cooperate. Monitor pool wait time and query latency, not just error rates. A connection leak looks like a latency problem before it looks like a failure."),e("Keep SQL close to the repository that owns it. The service should depend on a small interface, not on `*sql.DB`, so tests can use a fake and the storage layer can change. A repository method should accept a context and return domain values or domain errors. Do not leak `sql.ErrNoRows` through the entire application; translate it to `ErrNotFound` at the repository boundary. Do not return `*sql.Rows` to the service; that couples the caller to the driver and makes cleanup easy to miss."),e("Isolation is a business decision. Read committed is the common default; repeatable read and serializable reduce anomalies but increase contention and retries. `sql.TxOptions` can request an isolation level and mark a transaction read-only. A read-only transaction is a useful safety rail for reporting paths, and a serializable transaction must be prepared to fail with a serialization error, so the repository needs a bounded retry policy. Do not hide that policy inside a random loop with no backoff; name the retryable errors, cap attempts, and let the request context stop the retries."),n(String.raw`package main

import (
    "context"
    "database/sql"
    "fmt"
)

func inTx(ctx context.Context, db *sql.DB, work func(*sql.Tx) error) error {
    tx, err := db.BeginTx(ctx, &sql.TxOptions{Isolation: sql.LevelSerializable})
    if err != nil {
        return err
    }
    defer tx.Rollback()
    if err := work(tx); err != nil {
        return err
    }
    return tx.Commit()
}

func main() {
    fmt.Println(inTx != nil)
    var tx *sql.Tx
    fmt.Println(tx == nil)
}`,"The helper owns begin, rollback, and commit so every caller gets the same cleanup. The deferred rollback is a no-op after a successful commit."),e("Optimistic concurrency is often a better fit than a long lock. Add a version column, read it with the row, and update with `WHERE id = ? AND version = ?` while setting `version = version + 1`. Check `RowsAffected`; zero means another writer won the race, which is a conflict rather than a silent overwrite. This turns a lost update into a detectable domain event. For high-contention rows, pessimistic locking may be simpler, but it must be bounded by the same context deadline and transaction discipline."),n(String.raw`package main

import "fmt"

func updateUser() (string, []any) {
    return "UPDATE users SET name = ?, version = version + 1 WHERE id = ? AND version = ?", []any{"ada", 7, 3}
}

func main() {
    query, args := updateUser()
    fmt.Println(query)
    fmt.Println(args...)
}`,"The version predicate makes the update conditional. A zero row count is a conflict the caller can retry against fresh state, not a successful overwrite."),e("Query shape matters as much as query text. An index on the predicate and sort columns can turn a table scan into a range scan; a function around a column usually prevents index use. Avoid N+1 queries by joining or batching, and paginate with a stable key rather than a large OFFSET. Read the query plan for the slow paths you actually measured, not every query in the codebase. A repository that is correct but unindexed is still a production incident waiting for traffic."),s("Transactions and context","The context passed to BeginTx controls the transaction. If it is canceled, the driver should roll back and release the connection. A transaction that outlives the request holds locks and a pooled connection for work nobody will read. Put the transaction inside the request lifetime, keep external calls outside it, and let the caller cancel.","warn"),t("What does a zero RowsAffected from a versioned UPDATE usually mean?",["The database is down","Another writer changed the row or it no longer matches","The query returned too many rows","The transaction committed twice"],1,"The version predicate no longer matches, so the caller has a conflict to resolve rather than a silent overwrite."),d(String.raw`package main

import "fmt"

func main() {
    query := "SELECT * FROM users WHERE id = " + 7
    fmt.Println(query)
}`,'compile error: invalid operation: "SELECT * FROM users WHERE id = " + 7 (mismatched types string and untyped int). Even if you convert the number, concatenation is the wrong pattern: use a placeholder and an argument.'),s("Placeholders are driver-specific","Most drivers use `?`, PostgreSQL uses `$1`, and some use named parameters. The database/sql API does not normalize them. Write queries for the driver you use, and keep the placeholder style consistent within a repository. Never build a placeholder list by concatenating untrusted text; generate the right number of placeholders for the argument count and pass the values separately.","warn"),t("Why are bound parameters safer than string concatenation?",["They are faster to type","The driver sends values as data, not SQL syntax","They avoid transactions","They remove the need for a context"],1,"Parameter binding separates code from data, preventing injection and handling quoting."),t("What should you scan a nullable column into?",["A plain string","A sql.NullString or pointer","An int","A bool"],1,"NULL needs a nullable target; a plain string cannot represent absence."),t("When should a transaction end?",["After all network calls","At the boundary of the invariant it protects","Only at process shutdown","Before validating input"],1,"The transaction should cover exactly the writes that must be atomic, and no long external waits."),o("Deep Lab \xB7 Build a placeholder","Print `SELECT name FROM users WHERE id = ?` and the argument 7.",`package main

import "fmt"

func main() {
    // TODO: Print 'SELECT name FROM users WHERE id = ?' and the argument 7.
    fmt.Println("TODO: finish the lab")
}`,`SELECT name FROM users WHERE id = ?
7`,["Use fmt.Println twice.","Do not interpolate 7 into the SQL string."],`package main

import "fmt"

func main() {
    fmt.Println("SELECT name FROM users WHERE id = ?")
    fmt.Println(7)
}`,"The query text and the value travel separately. The driver binds the value, so quoting and injection are handled at the protocol boundary.")],underHood:"database/sql maintains a pool of driver connections. Each query checks out a connection, prepares or reuses a statement, executes, and returns the connection. Rows hold a connection until closed, which is why failing to close rows starves the pool. Context cancellation is passed to the driver; not every driver honors it immediately. Transactions pin a connection. Prepared statements can be cached per connection; the driver decides.",compare:"ORM frameworks in Rails and Django hide SQL behind models and migrations; Java\u2019s JDBC is a lower-level standard with explicit connections and result sets; Rust\u2019s sqlx checks queries at compile time. Go\u2019s database/sql is deliberately generic and explicit. It gives you a pool and parameter binding, but leaves query construction, scanning, and transaction policy to your repository layer.",retrieval:{prompt:"A query returns rows and the loop stops early on a business condition. What must happen to the rows, and what happens if it does not?",answer:"The rows must be closed, usually with `defer rows.Close()` immediately after the query. Closing releases the underlying connection back to the pool. If rows are not closed, the connection remains checked out; after enough leaks the pool is exhausted and every query blocks. Also check rows.Err after the loop to distinguish a clean stop from an iteration error.",hint:"Rows hold a pooled connection until closed."},drill:["Write a parameterized query and print only the query and args.","Scan a nullable string into sql.NullString and handle both cases.","Outline a transaction that transfers value between two rows.","List three pool settings and the failure each prevents."],agenda:["Minutes 0\u201320: run the query/args example and explain binding.","Minutes 20\u201345: design a repository interface with context and domain errors.","Minutes 45\u201370: write transaction boundaries for a transfer and a signup.","Minutes 70\u201395: solve sql-placeholders and test zero, one, and many arguments.","Minutes 95\u2013120: answer the retrieval prompt and audit one query for string interpolation."],book:"chapter 10 and the database/sql documentation; the Book has no SQL chapter, so read the package docs alongside it",checkpoint:l("Print a parameterized query and its single argument on separate lines.",`package main

import "fmt"

func main() {
    // TODO: Print a parameterized query and its single argument on separate lines.
    fmt.Println("TODO: finish the checkpoint")
}`,`SELECT 1 WHERE 1 = ?
1`,["Keep the placeholder in the SQL text.","Print the value separately."],`package main

import "fmt"

func main() {
    fmt.Println("SELECT 1 WHERE 1 = ?")
    fmt.Println(1)
}`),problem:"god-sql-placeholders"}),c({id:"god-28-cli",number:28,title:"Command-line tools with a contract",summary:"Parse flags with a FlagSet, separate parsing from execution, return exit codes, and make output usable by both humans and scripts.",tags:["CLI","Flags","Exit codes","Usage"],objectives:["Build a testable command with flag.FlagSet and a run function.","Choose exit codes and output streams from the caller\u2019s needs.","Validate arguments before doing side effects."],body:[e("A command-line tool has a small, unforgiving API: its flags, arguments, exit codes, stdin, stdout, and stderr. `flag.NewFlagSet` lets you define a command without touching the global flag set, so tests can parse their own arguments in parallel. Parse, validate, and only then execute. A `main` function should be a thin wrapper: call `run(args, stdin, stdout, stderr)`, map an error to an exit code, and return. That makes the command testable without spawning a process."),e("Exit code 0 means success. A nonzero code means failure, but the exact number is a contract with scripts. A common convention is 1 for a general failure and 2 for a usage error. Do not print an error and exit 0; automation will treat the failure as success. Write errors to stderr and normal output to stdout, so a caller can pipe stdout without capturing diagnostics. A `--help` flag should print usage to stdout and exit 0; a malformed invocation should print usage to stderr and exit 2."),n(String.raw`package main

import (
    "flag"
    "fmt"
    "io"
)

func run(args []string, out io.Writer) error {
    flags := flag.NewFlagSet("greet", flag.ContinueOnError)
    name := flags.String("name", "world", "name to greet")
    if err := flags.Parse(args); err != nil {
        return err
    }
    fmt.Fprintf(out, "hello, %s\n", *name)
    return nil
}

func main() {
    if err := run([]string{"-name=go"}, io.Discard); err != nil {
        panic(err)
    }
}`,"The FlagSet is local to the command. run accepts its arguments and output, so a test can call it directly."),e("Flags are strings, numbers, booleans, durations, and custom values. A boolean flag can be written `-verbose` or `-verbose=true`; a string flag needs `-name=value` or `-name value`. Positional arguments come after flags and are available from `flags.Args()`. Validate the count, reject unknown positional arguments, and check ranges before opening files or calling a network. A flag package parse error is a usage error, not a runtime error; map it to exit code 2 and show usage."),n(String.raw`package main

import (
    "fmt"
    "strconv"
)

func parseCount(text string) (int, error) {
    n, err := strconv.Atoi(text)
    if err != nil {
        return 0, fmt.Errorf("count must be an integer: %w", err)
    }
    if n < 1 {
        return 0, fmt.Errorf("count must be positive")
    }
    return n, nil
}

func main() {
    n, err := parseCount("3")
    fmt.Println(n, err)
    _, err = parseCount("zero")
    fmt.Println(err != nil)
}`,"Parsing and validation are separate from execution. The error carries context and the original cause."),e("Output has two audiences. Human output can be colorful and explanatory; machine output should be stable, documented, and optionally JSON. A `--json` flag is a common compromise, but do not switch formats based on whether stdout is a TTY without documenting it. A pipeline needs predictable bytes. Progress indicators belong on stderr so they do not corrupt piped data. A command that writes a file should print the path or a machine-readable result, not just \u201Cdone.\u201D"),e("Configuration precedence should be explicit: flags override environment variables, which override config files, which override defaults. Document the order and test it. Do not read environment variables deep inside a library; pass configuration values from main. For secrets, prefer stdin or a secret manager over a command-line flag, because process arguments are visible to other users on many systems. A CLI is an interface; treat its compatibility with the same care as an HTTP API."),A(String.raw`package main

import "flag"

func main() {
    flag.String("name", "go", "first registration")
    flag.String("name", "rust", "second registration")
}`,"runtime panic: flag redefined: name. A FlagSet owns one definition per name; reusing a name in the same set panics at registration, before parsing."),s("Test run, not main","A `run(args []string, stdout, stderr io.Writer) error` function can be tested for flags, validation, output, and errors without a subprocess. `main` should only wire `os.Args`, `os.Stdin`, `os.Stdout`, `os.Stderr`, and `os.Exit`. This separation also makes the command usable as a library entry point and keeps global state out of the tests. If the command needs a context, pass it into run rather than creating it inside.","note"),t("Where should errors be written?",["stdout","stderr","A log file only","The exit code only"],1,"stderr keeps diagnostics separate from machine-readable output on stdout."),t("What should a usage error exit with?",["0","1 or 2, consistently documented","255","The process should hang"],1,"A nonzero exit code signals failure; 2 is a common convention for usage errors."),t("Why use flag.NewFlagSet instead of the global flag set?",["It parses faster","It isolates a command\u2019s flags for testing and reuse","It supports more types","It avoids validation"],1,"A local FlagSet avoids global state and lets tests parse their own arguments."),o("Deep Lab \xB7 Parse a count","Use a FlagSet to parse `-count=3`, print the value, and print `ok` if parsing succeeds.",`package main

import "fmt"

func main() {
    // TODO: Use a FlagSet to parse '-count=3', print the value, and print 'ok' if parsing succeeds.
    fmt.Println("TODO: finish the lab")
}`,`3
ok`,['Call flags.Parse([]string{"-count=3"}).',"Print *count and ok when the error is nil."],`package main

import (
    "flag"
    "fmt"
)

func main() {
    flags := flag.NewFlagSet("count", flag.ContinueOnError)
    count := flags.Int("count", 1, "number of items")
    if err := flags.Parse([]string{"-count=3"}); err != nil {
        panic(err)
    }
    fmt.Println(*count)
    fmt.Println("ok")
}`,"The FlagSet owns its definitions and parse state. The pointer returned by Int is valid after Parse, and the error tells you whether the invocation was well formed.")],underHood:"flag parses arguments left to right until the first non-flag argument or `--`. It supports `-flag`, `--flag`, and `-flag=value`; boolean flags do not consume the next argument. A FlagSet can write usage to a chosen writer and return `flag.ErrHelp` for -h. `os.Exit` skips deferred functions, so do cleanup before exiting or return an error to main and exit there. Shells see only the exit status and the byte streams, not your intent.",compare:"Python\u2019s argparse, Rust\u2019s clap, and Node\u2019s commander offer richer help, subcommands, and completion. Go\u2019s flag package is small and standard, with subcommands built by composing FlagSets. The trade-off is less free polish for a predictable, dependency-free core. Many production CLIs add a library for help and completion while keeping parsing explicit.",retrieval:{prompt:"A script runs your CLI and checks `$?`. The command prints \u201Cinvalid input\u201D but exits 0. Explain the bug and the correct structure.",answer:"Exit 0 tells the shell the command succeeded, so the script continues and may use invalid output. The command should write the diagnostic to stderr, return a non-zero exit code (1 for runtime failure, 2 for usage), and keep main as the only place that calls os.Exit. A run function should return an error; main maps it to the exit code after cleanup.",hint:"The shell sees the status, not the message."},drill:["Write a run function with one string flag and one positional argument.","Return a usage error for an unknown flag and map it to exit code 2.","Add a --json flag and keep progress messages on stderr.","Test run with a bytes.Buffer for stdout and stderr."],agenda:["Minutes 0\u201320: run the greet command and inspect the flag parsing.","Minutes 20\u201345: add validation and separate parsing from execution.","Minutes 45\u201370: design exit codes and stdout/stderr policy.","Minutes 70\u201395: solve flag-value and test defaults, explicit values, and bad input.","Minutes 95\u2013120: answer the retrieval prompt and refactor main into run."],book:"chapter 1.2 and the flag package documentation",checkpoint:l("Parse `-name=go` with a FlagSet and print the value.",`package main

import "fmt"

func main() {
    // TODO: Parse '-name=go' with a FlagSet and print the value.
    fmt.Println("TODO: finish the checkpoint")
}`,"go",["Define the flag before parsing.","Dereference the returned pointer after Parse."],`package main

import (
    "flag"
    "fmt"
)

func main() {
    flags := flag.NewFlagSet("hello", flag.ContinueOnError)
    name := flags.String("name", "world", "name")
    _ = flags.Parse([]string{"-name=go"})
    fmt.Println(*name)
}`),problem:"god-flag-value"}),c({id:"god-29-observability",number:29,title:"Logs, metrics, and traces that answer questions",summary:"Emit structured logs with stable fields, measure the four golden signals, and propagate trace context across boundaries.",tags:["Observability","slog","Metrics","Tracing"],objectives:["Emit structured logs with stable keys and no secrets.","Choose metrics that reveal latency, traffic, errors, and saturation.","Propagate request and trace identifiers through context and logs."],body:[e("Observability is the ability to answer new questions about a running system without shipping new code. Logs record discrete events; metrics aggregate numbers over time; traces follow one request across services. They are complementary. A log without a request ID is hard to correlate; a metric without labels cannot explain which endpoint regressed; a trace without spans cannot show where time went. Start with the questions you need to answer: \u201CIs it slow?\u201D, \u201CFor whom?\u201D, \u201CWhich dependency?\u201D, \u201CSince when?\u201D Then choose the signal."),e("Structured logging emits key-value pairs, not a sentence to be parsed later. `log/slog` provides levels, attributes, groups, and handlers. Use stable keys such as `request_id`, `user_id`, `route`, `status`, `duration_ms`, and `error`. Keep the message short and put details in attributes. Do not log secrets, tokens, passwords, full request bodies, or personal data. Log at boundaries, not at every function entry. A log line should be useful to an operator under pressure, not a transcript of the call stack."),n(String.raw`package main

import (
    "bytes"
    "log/slog"
    "os"
    "strings"
)

func main() {
    var buffer bytes.Buffer
    handler := slog.NewTextHandler(&buffer, &slog.HandlerOptions{
        ReplaceAttr: func(groups []string, attr slog.Attr) slog.Attr {
            if attr.Key == slog.TimeKey {
                return slog.Attr{}
            }
            return attr
        },
    })
    logger := slog.New(handler)
    logger.Info("request", "route", "/users", "status", 200, "request_id", "r-7")
    os.Stdout.WriteString(strings.TrimSpace(buffer.String()) + "\n")
}`,"The handler writes stable key=value fields. Removing the time attribute makes the example deterministic; production logs should keep time."),e("Metrics are cheap to aggregate and expensive to label carelessly. Counters only increase: requests, errors, bytes. Gauges go up and down: queue depth, connections, goroutines. Histograms record distributions: request duration, payload size. The four golden signals are latency, traffic, errors, and saturation. Label by route, status class, and dependency, not by user ID or request ID; high-cardinality labels explode storage. Measure at the boundary and keep the metric name stable across releases."),n(String.raw`package main

import (
    "fmt"
    "sync"
    "sync/atomic"
)

type Metrics struct {
    mu       sync.Mutex
    requests map[string]int
    errors   atomic.Int64
}

func (m *Metrics) Record(route string, failed bool) {
    m.mu.Lock()
    m.requests[route]++
    m.mu.Unlock()
    if failed {
        m.errors.Add(1)
    }
}

func main() {
    m := &Metrics{requests: map[string]int{}}
    m.Record("/users", false)
    m.Record("/users", true)
    fmt.Println(m.requests["/users"], m.errors.Load())
}`,"A map guarded by a mutex stores per-route counts; an atomic counter tracks errors. The metric labels are bounded and known."),e("A trace is a tree of spans. Each span has a name, a start and end time, attributes, and a parent. The trace ID is propagated across process boundaries in headers such as `traceparent`. In Go, `context` carries the active span. Instrument inbound and outbound calls, database queries, and expensive internal steps. Do not create a span for every tiny function; the value is in the boundaries. Sample intelligently: keep all errors and a fraction of successes, and make the sampling decision consistent across a trace."),e("Correlation is the payoff. Put the request ID and trace ID in the context at the edge, include them in every log line, and return the request ID to the client for support. Propagate the context to downstream calls. When an alert fires, an operator should be able to go from a metric spike to a trace to the logs for that request. If those three systems use different identifiers, the investigation becomes manual. Standardize the keys and the propagation format early."),d(String.raw`package main

import "log/slog"

func main() {
    options := &slog.HandlerOptions{AddSource: "yes"}
    _ = slog.New(slog.NewTextHandler(nil, options))
}`,'compile error: cannot use "yes" (untyped string constant) as bool value in struct literal. AddSource is a boolean.'),s("Logs are not metrics","Do not compute rates or percentiles by counting log lines in production. Logs are sampled, dropped, and expensive to query at high volume. Use a counter for a rate and a histogram for a percentile. Reserve logs for events you may need to inspect individually. Conversely, do not put high-cardinality detail in metrics; attach it to a trace or a log line keyed by request ID.","warn"),t("Which signal answers \u201Chow long is the 95th percentile?\u201D",["A log line","A histogram metric","A trace span name","A counter"],1,"Histograms record distributions, which can be aggregated into percentiles across instances."),t("Why avoid user IDs as metric labels?",["They are not strings","High cardinality explodes storage and query cost","They change too slowly","They cannot be logged"],1,"Every unique label combination creates a time series; user IDs are unbounded."),t("What carries trace context across a service boundary?",["A global variable","A propagated header and the request context","The log file","The exit code"],1,"Trace context travels in headers such as traceparent and is stored in the request context."),o("Deep Lab \xB7 Structured fields","Use slog with a TextHandler to log `msg=started request_id=r-7`, removing time, and print the line.",`package main

import "fmt"

func main() {
    // TODO: Use slog with a TextHandler to log 'msg=started request_id=r-7', removing time, and print the line.
    fmt.Println("TODO: finish the lab")
}`,`level=INFO msg=started request_id=r-7
`,["Use ReplaceAttr to drop slog.TimeKey.",'Log with logger.Info("started", "request_id", "r-7").'],`package main

import (
    "bytes"
    "fmt"
    "log/slog"
)

func main() {
    var buffer bytes.Buffer
    handler := slog.NewTextHandler(&buffer, &slog.HandlerOptions{
        ReplaceAttr: func(groups []string, attr slog.Attr) slog.Attr {
            if attr.Key == slog.TimeKey {
                return slog.Attr{}
            }
            return attr
        },
    })
    slog.New(handler).Info("started", "request_id", "r-7")
    fmt.Print(buffer.String())
}`,"Structured fields keep the message stable while the attributes carry variable data. An operator can filter by request_id without parsing a sentence.")],underHood:"slog handlers format records and attributes; a Logger holds a handler and a context. Attributes are typed key-value pairs, and groups nest them. The default logger writes through the log package. OpenTelemetry provides vendor-neutral APIs for traces and metrics, but the concepts are independent of the library. Trace sampling and export are usually batched in the background; a blocked exporter can drop data, so monitor the telemetry pipeline itself.",compare:"The ELK stack and Loki aggregate logs; Prometheus and OpenTelemetry metrics store time series; Jaeger and Tempo store traces. Go\u2019s standard library gives you slog and httptrace, while OpenTelemetry provides the cross-language conventions. The important design work is the same everywhere: stable names, bounded cardinality, correlation IDs, and a sampling policy.",retrieval:{prompt:"An alert says p99 latency doubled, but average latency is unchanged. Which signal do you inspect first, and what would you compare across traces?",answer:"Inspect the latency histogram and its labels first: the tail moved while the average hid it. Then compare traces for slow requests against fast ones, looking at the slowest span, the dependency called, the route, and the status. Check whether the slowdown is concentrated in one route, one downstream, or one instance. Logs keyed by the same request ID can then show the specific failure or retry.",hint:"A tail change is a distribution question; then find the shared span."},drill:["Emit a structured log with request_id and status; remove time for a deterministic test.","Add a counter for requests and a histogram for duration.","Propagate a request ID through context into a downstream call.","Write one alert question and the signal that answers it."],agenda:["Minutes 0\u201320: run the slog example and inspect the fields.","Minutes 20\u201345: design a log schema with stable keys and redaction rules.","Minutes 45\u201370: add request, error, and duration metrics with bounded labels.","Minutes 70\u201395: solve log-level and test each level\u2019s threshold.","Minutes 95\u2013120: answer the retrieval prompt and trace one request end to end on paper."],book:"chapters 11 and 13 plus the log/slog, runtime/trace, and net/http/pprof documentation; the Book predates slog, so treat the docs as the primary source",checkpoint:l("Log `msg=ready level=INFO` with slog to a buffer, remove time, and print it.",`package main

import "fmt"

func main() {
    // TODO: Log 'msg=ready level=INFO' with slog to a buffer, remove time, and print it.
    fmt.Println("TODO: finish the checkpoint")
}`,`level=INFO msg=ready
`,["The handler writes to the buffer.","Info logs at INFO level."],`package main

import (
    "bytes"
    "fmt"
    "log/slog"
)

func main() {
    var buffer bytes.Buffer
    handler := slog.NewTextHandler(&buffer, &slog.HandlerOptions{
        ReplaceAttr: func(groups []string, attr slog.Attr) slog.Attr {
            if attr.Key == slog.TimeKey { return slog.Attr{} }
            return attr
        },
    })
    slog.New(handler).Info("ready")
    fmt.Print(buffer.String())
}`),problem:"god-log-level"}),c({id:"god-30-build",number:30,title:"Builds, tags, and the artifact",summary:"Cross-compile, embed assets, set version metadata with ldflags, use build tags for real platform differences, and make the build reproducible.",tags:["Build","Cross-compilation","ldflags","Embed","Reproducibility"],objectives:["Produce a static artifact for a target platform with the right flags.","Use go:embed and ldflags without turning the build into a mystery.","Keep build tags for platform differences and reproducible paths in CI."],body:[e('`go build` produces an executable for the current GOOS and GOARCH. Set `GOOS` and `GOARCH` to cross-compile; Go\u2019s standard library and pure-Go dependencies usually need no C toolchain. `CGO_ENABLED=0` produces a static binary for containers and scratch images. `-trimpath` removes local absolute paths, `-ldflags="-s -w"` strips symbol and debug tables (at the cost of some profiling detail), and `-o` chooses the output. A build is a pipeline: source -> compile -> link -> artifact. Record the exact command in CI.'),e("`//go:embed` includes files in the binary at compile time. The directive must be attached to a variable of type string, []byte, or embed.FS; the files must be in the same package directory or a subdirectory. Embedding is ideal for templates, migrations, and small static assets. It is not a filesystem: the files are read-only and fixed at build time. For large assets or user uploads, use object storage. For development, a filesystem fallback can make iteration faster, but production should use the embedded copy consistently."),n(String.raw`package main

import (
    "fmt"
    "runtime"
)

func main() {
    fmt.Println(runtime.GOOS + "/" + runtime.GOARCH)
    fmt.Println("trimpath: reproducible source paths")
}`,"The runtime target is available at run time. A cross-compiled binary reports the target it was built for, not the machine that built it."),e('Version metadata is usually injected at link time: `-ldflags "-X main.version=1.2.3 -X main.commit=abc123"`. The variables must be strings in package main. This keeps the source tree free of generated version files and lets CI stamp the artifact. Do not put secrets in ldflags; anyone with the binary can read them. `debug.ReadBuildInfo` exposes module versions and VCS settings when built with them. A `--version` command should print the same values an operator sees in the deployment metadata.'),n(String.raw`package main

import "fmt"

var (
    version = "dev"
    commit  = "none"
)

func main() {
    fmt.Println(version)
    fmt.Println(commit)
}`,'Build with -ldflags "-X main.version=1.2.3 -X main.commit=abc" to replace the defaults. The source stays runnable without a build system.'),e("Build tags select files at compile time. Use them for genuine platform or integration differences: a Linux syscall wrapper, a Windows service hook, a cgo alternative, or an integration test. The modern syntax is `//go:build linux && amd64`; place it before the package clause and follow it with a blank line. Tags are not feature flags and should not encode runtime configuration. Too many tags make it impossible to know which code a given artifact contains; keep the matrix small and test each target you ship."),e("Reproducibility means the same source and toolchain produce the same artifact. Pin the Go version in `go.mod` or CI, avoid embedding timestamps, use `-trimpath`, and sort generated inputs. `go version -m binary` shows the module versions and build settings embedded in the binary. A reproducible build makes it possible to verify that the artifact running in production came from the reviewed commit. It does not require bit-for-bit reproducibility for every platform, but it does require knowing which inputs changed."),e("Embedding deserves its own design review. `//go:embed` can attach a single file, a glob, or a directory tree to `string`, `[]byte`, or `embed.FS`. An `embed.FS` is a read-only filesystem: open and read files through `io/fs` so the same code can use embedded assets in production and `os.DirFS` in development. Do not serve the root of an embedded tree directly without checking paths; `fs.Sub` gives you a rooted subtree and avoids exposing files you did not intend to publish. Embedded assets are versioned with the binary, so a template change requires a rebuild, and a large asset raises every binary size and startup memory cost."),C("go",String.raw`//go:build linux && amd64

package main

import (
    "embed"
    "io/fs"
)

//go:embed templates/*.html
var templates embed.FS

func assets() fs.FS {
    sub, err := fs.Sub(templates, "templates")
    if err != nil {
        panic(err)
    }
    return sub
}`,"A build-tagged file and an embedded subtree. The build constraint selects the file for linux/amd64; fs.Sub roots the public view at templates instead of the whole package directory.","Go"),v(String.raw`CGO_ENABLED=0 GOOS=linux GOARCH=amd64 \
  go build -trimpath -buildvcs=true \
  -ldflags="-s -w -X main.version=$VERSION -X main.commit=$COMMIT" \
  -o dist/server ./cmd/server

go version -m dist/server`,"One explicit release command. Print the embedded module and VCS metadata after linking so the artifact can be audited without guessing which source produced it."),n(String.raw`package main

import (
    "fmt"
    "runtime"
    "runtime/debug"
)

func main() {
    info, ok := debug.ReadBuildInfo()
    fmt.Println(runtime.GOOS, runtime.GOARCH, runtime.Version())
    fmt.Println(ok)
    if ok {
        fmt.Println(info.Main.Path)
        for _, setting := range info.Settings {
            if setting.Key == "vcs.revision" || setting.Key == "vcs.modified" {
                fmt.Println(setting.Key, setting.Value)
            }
        }
    }
}`,"Build information is available at run time when the binary carries it. A --version command can print the same facts an operator sees in the deployment record."),e("Treat the build as a supply-chain boundary. `-buildvcs=true` records the revision and whether the working tree was dirty; a dirty build should not be released as a version. `go mod verify` checks the module cache against go.sum, and `govulncheck` reports known vulnerabilities reachable from your code. Generate an SBOM or a dependency inventory from the module graph if your organization requires one. None of these tools replaces a pinned toolchain and a reviewed source commit, but together they make the artifact explainable."),t("Why can a build tag not replace a runtime feature flag?",["Tags are evaluated after startup","Tags select files at compile time, so excluded code is absent from the artifact","Tags only work on Linux","Tags disable the linker"],1,"A build tag changes which source files exist for that build. A runtime flag must be present in every build that may need it."),d(String.raw`package main

import "fmt"

var version =

func main() {
    fmt.Println(version)
}`,"compile error: syntax error: unexpected newline, expected expression. A link-time variable still needs a valid Go initializer, even if CI overrides it."),s("Do not hide the build command","A Makefile, GoReleaser config, or CI YAML is useful, but the underlying `go build` invocation should be discoverable and documented. If a release depends on five environment variables, a specific linker flag, and a generated file, a new maintainer cannot reproduce it from the README. Put the command in one script, make it fail on error, and print the version and target it produced.","note"),t("What does CGO_ENABLED=0 usually produce?",["A dynamically linked binary","A static binary with no C runtime dependency","A Windows-only binary","A test binary"],1,"Disabling cgo avoids the C runtime and usually yields a portable static binary for pure-Go code."),t("When is go:embed appropriate?",["For user uploads","For small read-only assets fixed at build time","For a database","For secrets"],1,"Embedded files are compiled into the binary and cannot change at run time."),t("Why use -trimpath?",["To make the binary smaller","To remove local absolute paths for reproducible builds","To enable cgo","To strip all symbols"],1,"Trimpath replaces local paths so builds from different directories can match."),o("Deep Lab \xB7 Stamp a version",'Declare `version = "dev"` and print it, so a build can override it with -X main.version.',`package main

import "fmt"

func main() {
    // TODO: Declare 'version = "dev"' and print it, so a build can override it with -X main.version.
    fmt.Println("TODO: finish the lab")
}`,"dev",["Print the package variable.","The value is a string so ldflags can replace it."],`package main

import "fmt"

var version = "dev"

func main() {
    fmt.Println(version)
}`,"The default keeps the program runnable; the linker flag lets a release artifact carry its real version without a generated source file.")],underHood:"The linker combines compiled package archives and resolves symbol addresses. `-X` rewrites a string variable in the symbol table; it works only for string variables with an initializer. `-s` omits the symbol table and debug information, `-w` omits DWARF; both make debugging harder. `go:embed` is implemented by the compiler, which packages the bytes into the binary. Build tags are evaluated before compilation, so excluded files are not parsed for type errors.",compare:"C and C++ rely on external build systems and linkers; Rust uses cargo profiles and target triples; Java packages bytecode and a JVM. Go\u2019s build is a single command with environment-based target selection and linker flags. The simplicity is real, but production artifacts still need version stamping, reproducible paths, and a documented target matrix.",retrieval:{prompt:"A container image runs a Go binary built with CGO_ENABLED=1 on a different Linux distribution and fails with a missing shared library. Explain the cause and the two build changes you would try.",answer:"The binary is dynamically linked against a C library that is not present in the runtime image. Build with CGO_ENABLED=0 to produce a static binary when the dependencies are pure Go, or build inside the same base image as the runtime so the shared library versions match. A scratch or distroless image pairs well with a static binary; a dynamically linked one needs the matching libc.",hint:"Dynamic linking versus static linking, and matching the runtime image."},drill:["Cross-compile for linux/amd64 and inspect the file type.","Embed a small text file and print its contents from the binary.","Set version with -ldflags -X and print it.","Build with and without -trimpath and compare embedded paths."],agenda:["Minutes 0\u201320: build the version example and run it.","Minutes 20\u201345: cross-compile for linux/amd64 and record the command.","Minutes 45\u201370: embed a template and read it through embed.FS.","Minutes 70\u201395: solve platform-tag and print the target-specific label.","Minutes 95\u2013120: answer the retrieval prompt and write a reproducible build script."],book:"chapter 10.7 and the go command build documentation",checkpoint:l("Print `linux/amd64` as a literal build target line.",`package main

import "fmt"

func main() {
    // TODO: Print 'linux/amd64' as a literal build target line.
    fmt.Println("TODO: finish the checkpoint")
}`,"linux/amd64",["The target is a string in this exercise.","Use fmt.Println."],`package main

import "fmt"

func main() {
    fmt.Println("linux/amd64")
}`),problem:"god-platform-tag"})];var K=[c({id:"god-31-reflection",number:31,title:"Reflection is a runtime type inspection",summary:"Use reflect to inspect types and tags, mutate only addressable values, and keep reflection behind a small, tested boundary.",tags:["Reflection","Runtime types","Tags","Encoding"],objectives:["Inspect a value\u2019s type, kind, fields, and struct tags with reflect.","Set a value only through an addressable pointer and check CanSet.","Decide when reflection is justified and how to contain its complexity."],body:[e("Reflection lets a program inspect types and values at run time. `reflect.TypeOf(v)` returns a Type describing the dynamic type; `reflect.ValueOf(v)` returns a Value holding the data. `Kind` is the underlying representation (struct, slice, ptr, int), while `Type` is the named type. `NumField`, `Field`, and `Tag` expose struct metadata. This is how encoding/json, database/sql scanners, and validation libraries map between Go values and external formats. It is powerful, slow relative to direct code, and easy to get wrong."),e("A `reflect.Value` is not always settable. A value obtained from an interface or a non-pointer is read-only; `CanSet` reports whether assignment is allowed. To mutate, start from a pointer, call `Elem`, and verify the kind. `SetInt`, `SetString`, and `Set` require compatible types. A panic from reflection is a runtime failure, not a compile error, so validate kinds and types before setting. Keep the checks close to the operation and return an error rather than panicking in a library."),n(String.raw`package main

import (
    "fmt"
    "reflect"
)

type User struct {
    ID   int    `+`\`json:"id" db:"user_id"\`
    Name string \`json:"name"\`
}

func main() {
    t := reflect.TypeOf(User{})
    fmt.Println(t.Name(), t.Kind(), t.NumField())
    field, _ := t.FieldByName("ID")
    fmt.Println(field.Tag.Get("json"), field.Tag.Get("db"))
}`,"Type metadata includes the struct name, kind, field count, and tags. The tags are strings; parsing their syntax is the caller\u2019s job."),n(String.raw`package main

import (
    "fmt"
    "reflect"
)

func setInt(target any, value int) error {
    v := reflect.ValueOf(target)
    if v.Kind() != reflect.Pointer || v.IsNil() {
        return fmt.Errorf("target must be a non-nil pointer")
    }
    elem := v.Elem()
    if elem.Kind() != reflect.Int || !elem.CanSet() {
        return fmt.Errorf("target must point to a settable int")
    }
    elem.SetInt(int64(value))
    return nil
}

func main() {
    n := 0
    fmt.Println(setInt(&n, 7), n)
    fmt.Println(setInt(n, 8) != nil)
}`,"The function checks pointer, nil, kind, and CanSet before writing. The failure is returned as an error, not a panic."),e("Reflection has a cost: dynamic dispatch, allocation, and a lot of code that the compiler cannot type-check for you. Use it at the edges where the shape is genuinely dynamic: encoding, dependency injection, ORM mapping, or a generic validation framework. Do not use it to avoid designing an interface or a generic function. A reflective implementation should have a small surface, extensive tests, and a fast path for common concrete types where performance matters."),e('Struct tags are metadata, not behavior. A tag is a raw string with a conventional `key:"value"` syntax; `StructTag.Get` parses it, and malformed tags are silently ignored or return empty. Define the tag key in one place, document it, and validate it in tests. A tag rename is a wire-format change if an encoder uses it. Do not put secrets or executable instructions in tags. Tags are visible in the binary and in documentation tools.'),e("Reflection and interfaces solve different problems. An interface provides dynamic dispatch over a fixed method set, checked at compile time. Reflection inspects arbitrary types and fields at run time, with no compile-time guarantee. Prefer an interface when the behavior is known; prefer reflection when the shape is data-driven. If you need both, define a small interface for the common path and fall back to reflection only for types that do not implement it. That keeps the hot path fast and the dynamic path contained."),e("A reflective mapper should build its field index once per type, not call FieldByName on every value. Resolve the type to a plan: field index, wire name, offset or setter, and a validation rule. Cache that plan by reflect.Type. Then the hot path iterates a slice instead of searching names and reparsing tags. This is how encoders and ORMs keep reflection tolerable. Cache invalidation is trivial because a type is immutable for the life of the process, but the cache must be concurrency-safe."),n(String.raw`package main

import (
    "fmt"
    "reflect"
)

type User struct {
    ID   int    `+`\`json:"id"\`
    Name string \`json:"name"\`
}

func fieldIndex(t reflect.Type) map[string]int {
    plan := make(map[string]int, t.NumField())
    for i := 0; i < t.NumField(); i++ {
        field := t.Field(i)
        name := field.Tag.Get("json")
        if name == "" {
            name = field.Name
        }
        plan[name] = i
    }
    return plan
}

func main() {
    plan := fieldIndex(reflect.TypeOf(User{}))
    fmt.Println(plan["id"], plan["name"])
}`,"The plan maps a wire name to a field index once. A real encoder would cache this map by type and reuse it for every value."),e("Embedded fields complicate the plan. Promotion is not textual flattening; an ambiguous name at the same depth is not promoted, and a shallower field wins over a deeper one. `reflect.VisibleFields` returns the fields visible through embedding, but you still have to handle conflicts and tags. Do not invent a different rule from encoding/json unless you can explain why. If the mapping is central to the application, write contract tests with embedded and conflicting structs, not just flat ones."),t("Why cache a field plan by reflect.Type?",["Types change at run time","Field lookup and tag parsing are repeated work that can be done once per immutable type","It makes reflection type-safe","It avoids the garbage collector"],1,"A type is stable for the process lifetime, so a resolved plan can be reused safely and guarded by a mutex or sync.Map."),d(String.raw`package main

import (
    "fmt"
    "reflect"
)

func main() {
    t := reflect.TypeOf()
    fmt.Println(t)
}`,"compile error: not enough arguments in call to reflect.TypeOf. It needs a value whose dynamic type you want to inspect."),s("Reflection can see unexported fields but not set them","`reflect` can read the type and value of an unexported field in some cases, but `CanSet` is false and `Interface()` panics for values obtained from unexported fields. Do not use reflection to bypass encapsulation; it is fragile and may be restricted by future runtime checks. If a package needs to expose data, provide an exported method or a DTO. Reflection is for legitimate generic machinery, not for reaching into another package\u2019s private state.","warn"),t("What is the difference between Type and Kind?",["They are the same","Type is the named type; Kind is the underlying representation","Kind is only for structs","Type is only for pointers"],1,"A named type `User` has Kind struct but Type User; aliases and defined types share a kind."),t("When can a reflect.Value be set?",["Always","When it is addressable and CanSet reports true","When it is an interface","Only for strings"],1,"Settability requires an addressable value, usually obtained through a non-nil pointer\u2019s Elem."),t("When is reflection the right tool?",["To replace every interface","For data-driven encoding or mapping at a boundary","For ordinary business logic","To improve compile-time safety"],1,"Reflection fits dynamic shapes at boundaries; direct code or interfaces are better for known behavior."),o("Deep Lab \xB7 Read a struct tag",'Print the `json` tag of a field named Name in a struct with tag `json:"name"`.',`package main

import "fmt"

func main() {
    // TODO: Print the 'json' tag of a field named Name in a struct with tag 'json:"name"'.
    fmt.Println("TODO: finish the lab")
}`,"name",['Use field.Tag.Get("json").',"Print the returned string."],`package main

import (
    "fmt"
    "reflect"
)

type User struct {
    Name string \`json:"name"\`
}

func main() {
    field, _ := reflect.TypeOf(User{}).FieldByName("Name")
    fmt.Println(field.Tag.Get("json"))
}`,"Tags are metadata attached to struct fields. Reflection reads them; the encoder decides what they mean.")],underHood:"A reflect.Type is an interface over runtime type metadata. A reflect.Value holds a type pointer, a data pointer, and flags for addressability and read-only status. Interface values and reflect.Values can allocate when the concrete value does not fit in a word. Method calls through reflection use the same itab lookup as interfaces, plus argument packing. The compiler cannot inline or devirtualize a reflective call, which is why hot paths avoid it.",compare:"Java reflection exposes classes, fields, and methods with annotations; Python\u2019s getattr/setattr is dynamic by default; Rust has limited runtime reflection via Any and derives. Go\u2019s reflect is deliberately explicit and tag-oriented, with no runtime code generation. It is enough for encoders and mappers, but not a general metaprogramming system.",retrieval:{prompt:"A reflective setter panics with \u201Creflect: reflect.Value.SetInt using unaddressable value.\u201D What are the two likely causes and the fix?",answer:"The value was obtained from a non-pointer (so it is not addressable), or the code called Elem on something that is not a pointer. The fix is to accept a non-nil pointer, call ValueOf(ptr).Elem(), verify CanSet, and only then call SetInt. A value from an interface or a struct field copied by value is not settable.",hint:"Settability starts with a pointer and ends with CanSet."},drill:["Print the type, kind, and field count of a struct.","Read two tags from one field and print them.","Write a setter that rejects a non-pointer and a wrong kind.","Benchmark a reflective field read against a direct read."],agenda:["Minutes 0\u201320: run the type metadata example and inspect each result.","Minutes 20\u201345: build a safe setter with CanSet checks.","Minutes 45\u201370: parse a struct tag and validate its syntax.","Minutes 70\u201395: solve tag-name and handle a missing tag.","Minutes 95\u2013120: answer the retrieval prompt and decide whether one reflective helper should be an interface."],book:"chapter 12.1\u201312.3 and the reflect package documentation",checkpoint:l("Print the kind of an int value using reflect.",`package main

import "fmt"

func main() {
    // TODO: Print the kind of an int value using reflect.
    fmt.Println("TODO: finish the checkpoint")
}`,"int",["TypeOf returns a Type.","Kind reports the underlying representation."],`package main

import (
    "fmt"
    "reflect"
)

func main() {
    fmt.Println(reflect.TypeOf(1).Kind())
}`),problem:"god-tag-name"}),c({id:"god-32-unsafe",number:32,title:"Unsafe is a promise you cannot break",summary:"Understand unsafe.Pointer, Sizeof, Alignof, and the rules that keep a program valid, and use unsafe only when a measured need justifies the risk.",tags:["Unsafe","Memory layout","Pointers","Performance"],objectives:["Explain the valid conversions between pointers, unsafe.Pointer, and uintptr.","Measure struct size and field offsets with unsafe.Sizeof and Offsetof.","Decide when unsafe is justified and how to isolate it behind a safe API."],body:[e("The `unsafe` package lets a program step outside Go\u2019s type safety. `unsafe.Pointer` is a pointer that can convert to and from any pointer type. `uintptr` is an integer large enough to hold a pointer, but it is not a pointer and does not keep the object alive. `unsafe.Sizeof`, `Alignof`, and `Offsetof` report layout at compile time. These tools are necessary for some low-level libraries, FFI, and performance-sensitive code. They are also a way to create memory corruption, crashes, and code that breaks when the runtime changes."),e("The conversion rules matter. A pointer to T can convert to unsafe.Pointer and back to a pointer to the same T. It can convert to uintptr, but converting back is valid only in a single expression such as `(*T)(unsafe.Pointer(uintptr(p) + offset))`; storing the uintptr in a variable and converting later can lose the object to the garbage collector or observe a moved stack. The runtime does not track uintptr as a reference. \u201CIt works on my machine\u201D is not a proof of validity."),n(String.raw`package main

import (
    "fmt"
    "unsafe"
)

type Example struct {
    A int32
    B int64
    C int32
}

func main() {
    var e Example
    fmt.Println(unsafe.Sizeof(e))
    fmt.Println(unsafe.Offsetof(e.A), unsafe.Offsetof(e.B), unsafe.Offsetof(e.C))
}`,"The size includes alignment padding. On a 64-bit target, B is aligned to 8 bytes, so there is padding after A."),e("Struct layout is implementation-defined but predictable for a given target: fields are laid out in declaration order with alignment padding. Reordering fields can reduce size, but changing exported field order can break unkeyed composite literals and reflection-based code. `unsafe.Sizeof` is a compile-time constant for a type; it does not evaluate its argument. Use it to document a binary layout or to check an FFI struct, not to micro-optimize a normal application struct without measurement."),e("Unsafe code must be isolated. Put it in a small package with a safe API, document the invariants, and test with the race detector and checkptr instrumentation. `go vet` and the compiler\u2019s `-d=checkptr` can catch some invalid pointer conversions. Never expose unsafe.Pointer in a public API unless the caller is expected to uphold the same rules. A safe wrapper can validate lengths, lifetimes, and alignment once, so the rest of the program does not repeat the proof."),e("Most performance problems do not need unsafe. Slices, strings.Builder, buffers, and generics cover the common cases. A conversion that avoids a copy can matter in a hot path, but measure the allocation and the wall-clock cost first. A zero-copy string from a byte slice is invalid if the bytes are mutated later; the type system was protecting you. The performance gain is real only if the lifetime is provably correct. A use-after-free in Go is still a use-after-free."),n(String.raw`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    var value int64 = 42
    pointer := unsafe.Pointer(&value)
    fmt.Println(*(*int64)(pointer))
    fmt.Println(unsafe.Alignof(value))
}`,"A pointer can round-trip through unsafe.Pointer and back to its original type. The value remains a real int64 at a real address."),e("Go 1.20 added `unsafe.String`, `unsafe.StringData`, `unsafe.Slice`, and `unsafe.SliceData` as the supported way to build string and slice views without pointer arithmetic. `unsafe.String(&bytes[0], len(bytes))` creates a string header over the bytes; it does not copy them. The string is valid only while the byte slice is not mutated and remains alive for the lifetime of the string. If the bytes come from a pooled buffer, the pool must not reuse them while the string exists. `strings.Clone` is the explicit copy when those conditions cannot be guaranteed."),n(String.raw`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    bytes := []byte("gopher")
    view := unsafe.String(&bytes[0], len(bytes))
    fmt.Println(view)
    fmt.Println(len(view))
}`,"The string and the byte slice share storage. This is a read-only view by contract: any write to bytes after this point would violate the string immutability that callers assume."),e("Layout measurements are how unsafe earns its place in an FFI or binary protocol. Two structs with the same fields in different orders can have different sizes because alignment inserts padding. Reordering fields to reduce padding is safe only when the layout is not part of an external contract, and when unkeyed composite literals and reflection do not depend on the order. Measure with Sizeof and Offsetof on every target you ship; a size that is correct on amd64 is not a proof for 386 or arm64."),n(String.raw`package main

import (
    "fmt"
    "unsafe"
)

type Padded struct {
    A int8
    B int64
    C int8
}

type Packed struct {
    A int8
    C int8
    B int64
}

func main() {
    fmt.Println(unsafe.Sizeof(Padded{}))
    fmt.Println(unsafe.Sizeof(Packed{}))
}`,"The same fields cost different bytes because of alignment. This is a layout fact, not a language guarantee that is portable across every target without measurement."),e("Modern unsafe code should prefer the typed helpers over uintptr arithmetic, and should still be isolated behind a package with a narrow API. `unsafe.Add(pointer, offset)` is the supported pointer arithmetic form and keeps the result typed as unsafe.Pointer, but it does not add a bounds check. `unsafe.SliceData` returns the backing pointer for a slice, and `unsafe.StringData` returns the data pointer for a string. These helpers remove some casts, not the lifetime proof. A safe wrapper should document alignment, length, mutability, and the exact window in which the view is valid."),t("When is unsafe.String(&bytes[0], len(bytes)) valid?",["Always, because strings are immutable","While bytes is not mutated and remains alive for the string lifetime","Only for ASCII","Only after calling strings.Clone"],1,"The view shares storage with the slice. Mutating or reusing that storage invalidates the string contract."),d(String.raw`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    p := unsafe.Pointer(1)
    fmt.Println(p)
}`,"compile error: cannot convert 1 (untyped int constant) to unsafe.Pointer. A pointer must come from a real address, not an arbitrary integer."),s("uintptr is not a pointer","A `uintptr` does not keep its referent alive and is not updated if the stack moves. The only safe pattern is a single conversion expression that immediately converts back to unsafe.Pointer and then to a pointer type, with no function calls or assignments in between that could trigger a stack move. If you need to store an address, store a real pointer. This rule is subtle enough that most code should avoid uintptr entirely.","warn"),t("What does unsafe.Sizeof return?",["A run-time byte count","A compile-time constant size in bytes","The number of fields","The alignment only"],1,"Sizeof is a compile-time constant for the type of its argument; it does not evaluate the expression."),t("Why is storing a uintptr dangerous?",["It is too small","It does not keep the object alive or track a moving stack","It cannot be printed","It is always zero"],1,"uintptr is an integer, not a reference; the garbage collector may free or move the object."),t("When should unsafe be used?",["For every performance-sensitive function","When a measured need requires layout or zero-copy control, isolated behind a safe API","To bypass type errors in application code","For JSON encoding"],1,"Unsafe is a last resort for low-level requirements, not a general optimization."),o("Deep Lab \xB7 Measure a struct","Print the size of a struct with an int32 and an int64 using unsafe.Sizeof.",`package main

import "fmt"

func main() {
    // TODO: Print the size of a struct with an int32 and an int64 using unsafe.Sizeof.
    fmt.Println("TODO: finish the lab")
}`,"16",["On a 64-bit target, B aligns to 8 bytes, adding padding.","Pass a Pair value to unsafe.Sizeof."],`package main

import (
    "fmt"
    "unsafe"
)

type Pair struct {
    A int32
    B int64
}

func main() {
    fmt.Println(unsafe.Sizeof(Pair{}))
}`,"The size is 16, not 12: four bytes of padding align the int64. Layout is a target-specific fact, which is why unsafe code needs target-aware tests.")],underHood:"The Go runtime uses unsafe internally for slices, maps, interfaces, and the garbage collector. `unsafe.Pointer` is represented as a machine pointer; `uintptr` is an integer with no write barrier. Converting a pointer to uintptr and back can defeat the write barrier, which is why the rules are strict. Checkptr is a debugging mode that instruments conversions and reports suspicious pointer arithmetic. The race detector and checkptr add overhead and are not production features.",compare:"C gives unrestricted pointer arithmetic and manual memory management; Rust isolates unsafe in blocks with explicit invariants; Java has no pointer arithmetic at all. Go exposes a small unsafe package with documented conversion rules, but no borrow checker. The burden of proof is on the programmer, and the failure modes are memory corruption rather than a compile error.",retrieval:{prompt:"You need a zero-copy string view of a byte slice for a hot parser. State the lifetime rule that makes it safe, and the condition that makes it a bug.",answer:"The view is safe only while the byte slice is not modified and remains alive for the entire lifetime of the string. If any code mutates the bytes, or the slice is reused from a pool while the string is still referenced, the string\u2019s contents change or become invalid. The safe API should either copy or clearly document that the input must be immutable for the string\u2019s lifetime. In most parsers, the copy is cheaper than the lifetime bug.",hint:"Strings are immutable by contract; a view borrows that promise from bytes."},drill:["Print the size and alignment of int32, int64, and a struct containing both.","Print field offsets and explain the padding.","Read the unsafe.Pointer conversion rules and write one valid single-expression conversion.","Run a test with -gcflags=all=-d=checkptr and inspect any reports."],agenda:["Minutes 0\u201320: run the layout example and draw the bytes.","Minutes 20\u201345: calculate padding for two field orders and verify with Sizeof.","Minutes 45\u201370: inspect the pointer conversion rules and identify an invalid pattern.","Minutes 70\u201395: solve byte-sum without unsafe, then discuss when a zero-copy variant would be valid.","Minutes 95\u2013120: answer the retrieval prompt and write a safe API boundary for one unsafe operation."],book:"chapter 13 and the unsafe package documentation; read the Go 1.17 unsafe rules",checkpoint:l("Print the size of an int64 using unsafe.Sizeof.",`package main

import "fmt"

func main() {
    // TODO: Print the size of an int64 using unsafe.Sizeof.
    fmt.Println("TODO: finish the checkpoint")
}`,"8",["int64 is eight bytes on the supported targets.","Pass the variable to Sizeof."],`package main

import (
    "fmt"
    "unsafe"
)

func main() {
    var n int64
    fmt.Println(unsafe.Sizeof(n))
}`),problem:"god-byte-sum"}),c({id:"god-33-advanced-generics",number:33,title:"Type sets, generic data structures, and constraints as documentation",summary:"Write reusable containers and algorithms with precise constraints, understand type-set unions, and avoid generics that make code harder to read.",tags:["Generics","Type sets","Constraints","Data structures"],objectives:["Define constraints that admit exactly the operations a generic body needs.","Build a generic container with a safe zero value and a clear API.","Recognize when a type parameter adds complexity without reuse."],body:[e("A constraint is an interface used in a type parameter list. It can contain methods, type terms, or both. A type term such as `~int` admits any type whose underlying type is int; a union `~int | ~float64` admits either. The compiler checks the generic body against the type set: if the body uses `+`, every type in the set must support it. An empty type set makes the function uncallable, which is usually a constraint bug. Constraints are documentation: a reader can see exactly which operations are promised."),e("Generic containers are useful when the container logic is independent of the element type: stacks, queues, sets, caches, and result types. Keep the zero value useful when possible. A `Stack[T]` with a nil slice is ready to push and reports zero length. Do not return the internal slice; expose a copy or an iterator. A generic container should not become a framework. If it needs a dozen methods and a complex policy, a concrete type with a small interface is often clearer."),n(String.raw`package main

import "fmt"

type Number interface{ ~int | ~float64 }

func Sum[T Number](values []T) T {
    var total T
    for _, value := range values {
        total += value
    }
    return total
}

type Count int

func main() {
    fmt.Println(Sum([]int{1, 2, 3}))
    fmt.Println(Sum([]Count{4, 5}))
}`,"The tilde admits the defined type Count because its underlying type is int. The body needs only +, which the type set guarantees."),n(String.raw`package main

import "fmt"

type Stack[T any] struct{ items []T }

func (s *Stack[T]) Push(value T) { s.items = append(s.items, value) }
func (s *Stack[T]) Pop() (T, bool) {
    var zero T
    if len(s.items) == 0 {
        return zero, false
    }
    last := len(s.items) - 1
    value := s.items[last]
    s.items = s.items[:last]
    return value, true
}

func main() {
    var s Stack[string]
    s.Push("go")
    s.Push("deep")
    value, ok := s.Pop()
    fmt.Println(value, ok, len(s.items))
}`,"The zero Stack is empty and ready. Pop returns a zero value plus false rather than panicking on an empty stack."),e("The `comparable` constraint is required for `==`, `!=`, and map keys. It is satisfied by booleans, numbers, strings, pointers, channels, interfaces, and structs/arrays of comparable types. It is not satisfied by slices, maps, or functions. If a generic function needs to compare values, make the constraint explicit; do not accept `any` and use reflection. `cmp.Ordered` is the standard constraint for ordered types and pairs with `cmp.Compare`, which handles NaN and mixed floats correctly."),e("Generics and interfaces are different tools. A type parameter is chosen at compile time and can enable operations on the underlying type. An interface is a run-time value with dynamic dispatch. Use generics for homogeneous containers and algorithms where the type is known at the call site. Use interfaces for heterogeneous behavior and substitution. A generic function that takes an interface constraint with methods can do both; the method set is the contract, and the type parameter adds static typing at the call site."),e("Do not over-generalize. A generic function used with exactly one type is a concrete function with extra syntax. A generic abstraction that hides a simple loop behind three type parameters is harder to read and slower to compile. Start concrete; extract a generic when the second or third use appears and the shape is stable. The standard library\u2019s `slices` and `maps` packages are good models because each function is small, named after the operation, and constrained to exactly what it needs."),d(String.raw`package main

import "fmt"

type Number interface{ int | float64 }

func main() {
    var n Number = 1
    fmt.Println(n)
}`,"compile error: cannot use type Number outside a type constraint: interface contains type constraints. A type-set interface is a constraint, not a value type."),s("Constraint unions are not sum types","`~int | ~string` describes a set of types a type parameter may be instantiated with. It does not create a value that can hold either an int or a string at run time. A variable of type T has one concrete type per instantiation. If you need a value that can be one of several shapes at run time, use an interface or a tagged struct. Generics are compile-time polymorphism, not a discriminated union.","warn"),t("What does a type term with ~ mean?",["The exact type only","Any type with that underlying type","A pointer to the type","A run-time conversion"],1,"The tilde admits defined types whose underlying type matches the term."),t("Why use cmp.Ordered instead of a custom int|float64 union?",["It is shorter","It covers all ordered types and pairs with cmp.Compare","It allows slices","It removes the need for a constraint"],1,"cmp.Ordered is the standard constraint for ordering and handles the full set of ordered types."),t("When is a generic container a poor choice?",["When the element type varies","When the container has one concrete use and no reuse","When the zero value is useful","When it exposes a small API"],1,"A generic wrapper around one type adds syntax and compile time without a reuse benefit."),o("Deep Lab \xB7 A generic pair",'Write `Pair[A, B any]` with fields First and Second, create Pair[int, string]{1, "go"}, and print both fields.',`package main

import "fmt"

func main() {
    // TODO: Write 'Pair[A, B any]' with fields First and Second, create Pair[int, string]{1, "go"}, and print both fields.
    fmt.Println("TODO: finish the lab")
}`,"1 go",["Use a composite literal with the two type arguments.","Print First and Second."],`package main

import "fmt"

type Pair[A, B any] struct {
    First  A
    Second B
}

func main() {
    pair := Pair[int, string]{First: 1, Second: "go"}
    fmt.Println(pair.First, pair.Second)
}`,"The two type parameters are independent. The zero value has zero First and Second, which is useful for a simple record.")],underHood:"The compiler instantiates generic functions for the types used, or uses a shape-based representation that shares code for types with the same layout. The implementation strategy is not specified. Constraint satisfaction is checked at compile time; a type set with methods and terms requires both. Generic code can increase binary size and compile time. The runtime does not carry type parameters, so reflection sees the instantiated type, not the generic declaration.",compare:"Rust monomorphizes traits and supports associated types; C++ templates are instantiated with textual substitution and weaker constraints; Java erases type parameters and boxes primitives. Go checks a single generic body against an explicit type set and leaves code generation to the compiler. The model is closer to Rust\u2019s safety than Java\u2019s erasure, with a smaller feature set and no operator overloading.",retrieval:{prompt:"You write `func Contains[T any](values []T, target T) bool` and the compiler rejects `values[i] == target`. What is the fix, and what does it say about the function\u2019s contract?",answer:"Change the constraint from `any` to `comparable`: `func Contains[T comparable](...)`. The body needs ==, so the constraint must promise it. The fix also documents the contract: the function only accepts types whose values can be compared, which excludes slices, maps, and functions. Accepting `any` was too broad for the operation.",hint:"The constraint must admit every operation in the body."},drill:["Write a generic Sum with a tilde constraint and call it with a defined type.","Write a generic Stack and test the empty Pop.","Write Contains with comparable and test strings and structs.","Try an empty type set and read the compiler error."],agenda:["Minutes 0\u201320: run the Sum example with int and a defined type.","Minutes 20\u201345: build a generic Stack and test its zero value.","Minutes 45\u201370: write Contains and explain comparable.","Minutes 70\u201395: solve iterator-sum and test empty, single, and many values.","Minutes 95\u2013120: answer the retrieval prompt and remove one unnecessary type parameter."],book:"chapter 8 and the slices, maps, and cmp package documentation",checkpoint:l("Write `First[T any](values []T) T` and print the first value of `[]int{4, 5}`.",`package main

import "fmt"

func main() {
    // TODO: Write 'First[T any](values []T) T' and print the first value of '[]int{4, 5}'.
    fmt.Println("TODO: finish the checkpoint")
}`,"4",["Inference determines T from the slice.","Index the first element."],`package main

import "fmt"

func First[T any](values []T) T {
    return values[0]
}

func main() {
    fmt.Println(First([]int{4, 5}))
}`),problem:"god-iterator-sum"}),c({id:"god-34-performance",number:34,title:"Measure, then change one thing",summary:"Use benchmarks, allocation counts, CPU and memory profiles, and escape analysis to find the real cost before optimizing.",tags:["Performance","Benchmarks","Profiling","Allocations"],objectives:["Write a benchmark that measures the operation and not its setup.","Read allocation counts, CPU profiles, and escape analysis output.","Optimize the dominant cost and verify the change with a measurement."],body:[e("Performance work starts with a question and a measurement. \u201CThis endpoint is slow\u201D is a question; a profile is evidence. Go provides benchmarks (`testing.B`), allocation counts (`testing.AllocsPerRun`), CPU and memory profiles (`pprof`), execution traces, and compiler diagnostics (`-gcflags=-m`). The first step is to reproduce the workload and record a baseline. The second is to find the dominant cost, not the most interesting line of code. The third is to change one thing and measure again."),e("A benchmark must measure the operation, not setup. Use `b.ResetTimer()` after expensive setup, keep the result in a package-level sink so the compiler cannot eliminate the work, and report allocations with `b.ReportAllocs()`. `b.N` is chosen by the harness to produce a stable measurement. A benchmark that allocates a new input every iteration measures allocation plus work; that may be realistic, but say so. Compare benchmarks only when the workload and environment match."),n(String.raw`package main

import (
    "fmt"
    "strings"
    "testing"
)

func main() {
    result := testing.Benchmark(func(b *testing.B) {
        for i := 0; i < b.N; i++ {
            _ = strings.Join([]string{"go", "deep"}, "-")
        }
    })
    fmt.Println(result.N > 0)
}`,"testing.Benchmark runs the same harness as go test -bench. The boolean confirms the benchmark executed; the timing is environment-dependent."),e("CPU profiles show where time is spent, sampled by the runtime. Memory profiles show where allocations happen, not where memory is retained. A block profile shows goroutines waiting on synchronization; a mutex profile shows contention. Use `go tool pprof` to inspect the top functions and the call graph. A flat profile tells you the function itself; a cumulative profile includes callees. Start with the flat top and the cumulative path that explains the latency. A profile is a sample, not a verdict."),n(String.raw`package main

import (
    "fmt"
    "strings"
    "testing"
)

func main() {
    allocs := testing.AllocsPerRun(100, func() {
        var b strings.Builder
        for i := 0; i < 4; i++ {
            b.WriteString("go")
        }
        _ = b.String()
    })
    fmt.Println(allocs >= 1)
}`,"AllocsPerRun reports the average allocation count. Builder still allocates its buffer once; the point is to compare implementations under the same measurement."),e("Escape analysis explains why a value moved to the heap. `go build -gcflags=-m` prints decisions such as \u201Cmoved to heap: x.\u201D Returning a pointer, storing a pointer in an interface, capturing a variable in an escaping closure, or sending a pointer on a channel can force an allocation. Not every escape is avoidable or worth avoiding. A small allocation in a cold path is irrelevant; an allocation per item in a hot loop may dominate. Fix the allocation that the profile shows, not the one that looks clever."),e("Optimization has a budget. Faster code that is harder to read, less safe, or more memory-hungry may be a bad trade. Measure latency, throughput, allocations, and memory retention together. A change that reduces CPU but increases memory tenfold can be worse for a container with a tight limit. A change that helps the average but hurts p99 can be worse for users. Write down the goal before optimizing, and stop when the measurement meets it."),d(String.raw`package main

import "testing"

func main() {
    result := testing.Benchmark(func(b *testing.B) {
        for i := 0; i < b.N(); i++ {
        }
    })
    _ = result
}`,"compile error: b.N is not a function; it is an integer field. Use b.N directly in the loop condition."),e("A single benchmark run is an anecdote. Use `-count=10` and `benchstat` to compare distributions rather than one ns/op number. Keep the machine quiet, pin GOMAXPROCS when concurrency is part of the question, and report the Go version and CPU with the result. `-benchmem` adds allocs/op and bytes/op, which often explain a latency change better than the wall-clock number. If a change is within the run-to-run noise, it is not evidence. The benchmark file should be reviewable: setup outside the timer, `b.ReportAllocs`, and a sink for the result."),v(String.raw`go test -run '^$' -bench BenchmarkParse -benchmem -count=10 ./... > old.txt
# apply one change
go test -run '^$' -bench BenchmarkParse -benchmem -count=10 ./... > new.txt
benchstat old.txt new.txt`,"Ten runs per side and a statistical comparison. The -run filter skips ordinary tests so only benchmarks execute."),e("Profiles answer different questions. CPU profile: where time is spent on the sampled stacks. Heap profile: where allocations happened, with inuse_space versus alloc_space. Block and mutex profiles: where goroutines wait. Execution trace: scheduling, syscalls, and GC over a timeline. Use the smallest profile that answers the question, and capture it from a workload that resembles production. A profile from an idle process is a map of nothing."),s("Beware the dead-code elimination","If a benchmark computes a value and never uses it, the compiler may remove the computation. Assign the result to a package-level variable or a sink that escapes. The same applies to `testing.AllocsPerRun`: if the result is unused, the allocation may be optimized away. A benchmark that measures nothing is worse than no benchmark because it creates false confidence.","warn"),t("Why run a benchmark with -count=10 and compare with benchstat?",["To make the benchmark slower","To separate a real change from run-to-run noise","To disable the garbage collector","To compile the benchmark"],1,"Repeated runs expose variance; benchstat compares distributions instead of trusting one number."),t("What does b.ResetTimer do?",["Resets the iteration count","Excludes setup from the measured time","Clears allocations","Restarts the process"],1,"ResetTimer starts a fresh measurement after expensive setup."),t("What does a memory profile show?",["Retained memory only","Where allocations happen","CPU time by function","Goroutine count"],1,"The memory profile samples allocation sites; retention requires a heap profile at a point in time."),t("When should you stop optimizing?",["When the code looks clever","When the measured goal is met and the trade-offs are acceptable","After one change","When the benchmark is green"],1,"Optimization is goal-directed; stop when the evidence says the goal is met and the cost is acceptable."),o("Deep Lab \xB7 Count allocations","Use testing.AllocsPerRun to run a function that appends to a preallocated slice and print whether the average is below 1.",`package main

import "fmt"

func main() {
    // TODO: Use testing.AllocsPerRun to run a function that appends to a preallocated slice and print whether the average is below 1.
    fmt.Println("TODO: finish the lab")
}`,"true",["The slice is preallocated with capacity 4.","The append should not grow the backing array."],`package main

import (
    "fmt"
    "testing"
)

func main() {
    allocs := testing.AllocsPerRun(100, func() {
        values := make([]int, 0, 4)
        values = append(values, 1, 2, 3, 4)
        _ = values
    })
    fmt.Println(allocs < 1)
}`,"Preallocation removes the growth allocation, but the slice header itself may still escape. Measure the whole operation, not just the append.")],underHood:"The benchmark harness runs the function with increasing N until the measurement is stable enough, then reports ns/op and allocs/op. CPU profiling samples stacks at roughly 100 Hz; memory profiling samples allocations with a configurable rate. Escape analysis is a compile-time dataflow analysis; it is conservative and can change between compiler versions. `GODEBUG=gctrace=1` prints garbage-collection cycles and heap sizes for a quick sanity check.",compare:"C and C++ use external profilers and manual allocators; Java uses JIT warmup and JFR; Rust uses criterion and cargo-flamegraph. Go\u2019s tooling is built in and assumes a garbage-collected runtime, so allocation reduction is often the highest-leverage optimization. The workflow is the same everywhere: baseline, profile, change one variable, re-measure.",retrieval:{prompt:"A benchmark reports 100 ns/op and 3 allocs/op, but production latency is 20 ms. Name three reasons the benchmark may not represent production.",answer:"The benchmark may measure a warm, in-memory path while production waits on network or disk; the input size or distribution may differ; and the benchmark may exclude serialization, contention, or garbage-collection pressure. It may also run on a different CPU or with a different GOMAXPROCS. A benchmark is a controlled experiment, not a production trace. Use real workloads, profiles, and tail latency to close the gap.",hint:"Workload, environment, and excluded work."},drill:["Write a benchmark for strings.Join and one for Builder; compare allocations.","Run a CPU profile for a small program and inspect the top function.","Use -gcflags=-m to find one escaping value.","Change one allocation and re-run the benchmark to verify the effect."],agenda:["Minutes 0\u201320: run the benchmark harness and explain b.N.","Minutes 20\u201345: compare two implementations with AllocsPerRun.","Minutes 45\u201370: read a CPU profile and identify the dominant function.","Minutes 70\u201395: solve dedupe-sorted and measure the allocation profile.","Minutes 95\u2013120: answer the retrieval prompt and write a performance goal with a stopping condition."],book:"chapter 13 and the testing, runtime/pprof, and runtime/trace documentation",checkpoint:l("Run a benchmark function once with testing.Benchmark and print whether N is positive.",`package main

import "fmt"

func main() {
    // TODO: Run a benchmark function once with testing.Benchmark and print whether N is positive.
    fmt.Println("TODO: finish the checkpoint")
}`,"true",["testing.Benchmark runs the function.","result.N is the iteration count chosen by the harness."],`package main

import (
    "fmt"
    "testing"
)

func main() {
    result := testing.Benchmark(func(b *testing.B) {
        for i := 0; i < b.N; i++ {
        }
    })
    fmt.Println(result.N > 0)
}`),problem:"god-dedupe-sorted"}),c({id:"god-35-security",number:35,title:"Security is a set of boundaries",summary:"Validate untrusted input, use constant-time comparison for secrets, avoid injection and path traversal, and keep secrets out of logs and binaries.",tags:["Security","Validation","Cryptography","Injection"],objectives:["Validate inputs at trust boundaries and fail closed on ambiguity.","Use crypto/rand, constant-time comparison, and safe path handling.","Recognize injection, traversal, and secret-leak risks in Go code."],body:[e("Security starts with a trust boundary. Data from a network, a file, a command-line flag, or another service is untrusted until validated. Validation means checking type, length, range, format, and allowed values against a policy. It is not the same as escaping for a particular sink. A value can be a valid email and still be dangerous in a shell command or a SQL query. Validate at the boundary, then encode for the sink. Fail closed: if validation is ambiguous, reject rather than guess."),e("Injection happens when data is interpreted as code. SQL injection is prevented by bound parameters, not by escaping quotes. Shell injection is prevented by avoiding a shell or passing arguments separately (`exec.Command(name, args...)` does not invoke a shell). HTML injection is prevented by contextual escaping (`html/template`, not `text/template`, for HTML). Path traversal is prevented by resolving the path and checking that it stays under the intended root, not by stripping `..` once. Each sink has its own encoding rules."),n(String.raw`package main

import (
    "crypto/subtle"
    "fmt"
)

func main() {
    provided := []byte("token-7")
    expected := []byte("token-7")
    equal := subtle.ConstantTimeCompare(provided, expected) == 1
    fmt.Println(equal)
}`,"ConstantTimeCompare avoids leaking the matching prefix through timing. It returns 1 only for equal byte slices."),n(String.raw`package main

import (
    "fmt"
    "path/filepath"
    "strings"
)

func safeJoin(root, name string) (string, error) {
    path := filepath.Join(root, name)
    relative, err := filepath.Rel(root, path)
    if err != nil || relative == ".." || strings.HasPrefix(relative, ".."+string(filepath.Separator)) {
        return "", fmt.Errorf("path escapes root")
    }
    return path, nil
}

func main() {
    path, err := safeJoin("/srv/data", "reports/day.txt")
    fmt.Println(path, err)
    _, err = safeJoin("/srv/data", "../secret")
    fmt.Println(err != nil)
}`,"Join normalizes the path; Rel checks whether the result escaped the root. String prefix checks must include the separator to avoid matching a sibling directory."),e("Use `crypto/rand` for tokens and keys, not `math/rand`. `math/rand` is deterministic and predictable; it is fine for simulations and tests, not for secrets. Use `crypto/subtle.ConstantTimeCompare` for comparing MACs, tokens, and password hashes. Password storage needs a slow, salted KDF such as Argon2id, scrypt, or bcrypt; hashing with SHA-256 is not enough. Do not invent cryptography. Use the standard library\u2019s high-level constructions and a well-reviewed library for password hashing."),e("Secrets leak in logs, error messages, URLs, command-line arguments, and build artifacts. Do not log request bodies, authorization headers, cookies, or full connection strings. Redact at the logging layer, not at every call site. Do not put secrets in `-ldflags` values; they are embedded in the binary. Prefer environment variables or a secret manager, and never commit a `.env` file. A secret in a git history is compromised even if you delete it later; rotate it."),e("Defense in depth means more than one control. Validate input, use parameterized queries, apply least privilege to database users, set timeouts and size limits, and log security-relevant events without the secret values. A WAF or a framework filter can help, but it is not a substitute for correct code. Review the trust boundary for every new endpoint, file operation, and outbound request. The most expensive vulnerabilities are usually simple assumptions that were never written down."),d(String.raw`package main

import (
    "crypto/subtle"
    "fmt"
)

func main() {
    equal := subtle.ConstantTimeCompare("token", "token")
    fmt.Println(equal)
}`,'compile error: cannot use "token" (untyped string constant) as []byte value. Convert both operands to []byte; the function compares bytes, not strings.'),e("Secrets must come from a cryptographic source. `crypto/rand.Read` fills a byte slice from the operating system CSPRNG; `math/rand` is predictable and must never generate tokens, session IDs, password-reset codes, or keys. Encode random bytes with `base64.RawURLEncoding` when the token travels in a URL or header, and store only a hash of the token if the database is compromised. Give tokens an expiry, scope, and revocation path. A long random string is not a session protocol by itself."),n(String.raw`package main

import (
    "crypto/rand"
    "encoding/base64"
    "fmt"
)

func token() (string, error) {
    bytes := make([]byte, 16)
    if _, err := rand.Read(bytes); err != nil {
        return "", err
    }
    return base64.RawURLEncoding.EncodeToString(bytes), nil
}

func main() {
    value, err := token()
    fmt.Println(err)
    fmt.Println(len(value))
}`,"Sixteen random bytes encode to a 22-character URL-safe token. The error is checked because a failing CSPRNG must not silently produce a weak secret."),t("Which source is appropriate for a session token?",["math/rand seeded with time","crypto/rand","A counter in the database","The current timestamp hashed once"],1,"crypto/rand is the operating system CSPRNG; predictable sources are unsuitable for secrets."),s("Timing attacks are subtle","A normal string comparison can return as soon as it finds a mismatch, leaking information about the matching prefix through timing. Constant-time comparison always examines the same bytes in the same order. It is necessary for MACs, tokens, and other secret comparisons, but it does not make a hash function secure or a password KDF fast enough. Use it at the right layer and measure the actual threat model.","warn"),t("What prevents SQL injection?",["Escaping quotes manually","Bound parameters and separate query text","A WAF only","Using a string builder"],1,"Parameter binding keeps data out of the SQL grammar; manual escaping is easy to get wrong."),t("Why use crypto/rand for tokens?",["It is faster","It is unpredictable and suitable for secrets","It produces shorter strings","It is deterministic"],1,"math/rand is predictable; crypto/rand is designed for cryptographic use."),t("What is path traversal?",["A slow filesystem read","Using ../ or absolute paths to escape an intended directory","A symlink to a missing file","A malformed URL"],1,"Traversal escapes the intended root; resolve and verify the final path stays inside it."),o("Deep Lab \xB7 Constant-time equality","Compare two equal byte slices with subtle.ConstantTimeCompare and print the boolean result.",`package main

import "fmt"

func main() {
    // TODO: Compare two equal byte slices with subtle.ConstantTimeCompare and print the boolean result.
    fmt.Println("TODO: finish the lab")
}`,"true",["ConstantTimeCompare returns 1 for equal slices.","Compare the result with 1."],`package main

import (
    "crypto/subtle"
    "fmt"
)

func main() {
    equal := subtle.ConstantTimeCompare([]byte("go"), []byte("go")) == 1
    fmt.Println(equal)
}`,"The comparison time depends on the length, not the position of the first mismatch. That property matters when the compared value is a secret.")],underHood:"ConstantTimeCompare uses a bitwise accumulation over the bytes and returns 1 only if all bytes match and the lengths are equal. crypto/rand reads from the operating system\u2019s CSPRNG. html/template escapes based on context (HTML text, attribute, URL, JavaScript) and is safer than string concatenation for HTML. filepath.Rel resolves lexical components but does not resolve symlinks; use filepath.EvalSymlinks when symlink escapes are in scope.",compare:"OWASP provides cross-language guidance on injection, authentication, and secrets; Rust\u2019s type system prevents some memory safety issues but not SQL injection; Java\u2019s SecurityManager is deprecated. Go\u2019s standard library gives safe primitives, but the application must choose them. Security is not a language feature; it is a set of boundary decisions and reviews.",retrieval:{prompt:'A file download handler builds a path with `filepath.Join(root, r.URL.Query().Get("name"))`. Explain the vulnerability and the check that fixes it.',answer:"An attacker can pass `../../etc/passwd` or an encoded traversal sequence, and Join normalizes it outside root. Resolve the path, compute `filepath.Rel(root, path)`, and reject if the relative path is `..` or starts with `..` plus a separator. Also reject absolute paths and consider symlinks with EvalSymlinks. The check must happen after normalization and before opening the file.",hint:"Join is not a security boundary; Rel is the check."},drill:["Write a validator for an email or identifier with length and character limits.","Build a shell command with exec.Command and separate arguments; explain why no shell is involved.","Write safeJoin and test `..`, an absolute path, and a normal relative path.","Find one place a secret could be logged and add redaction."],agenda:["Minutes 0\u201320: run the constant-time and safe-path examples.","Minutes 20\u201345: list the trust boundaries in a small HTTP service.","Minutes 45\u201370: write validation plus sink-specific encoding for SQL and HTML.","Minutes 70\u201395: solve constant-equal and test equal, unequal, and different-length inputs.","Minutes 95\u2013120: answer the retrieval prompt and review one log line for secret leakage."],book:"chapter 13 and the crypto, html/template, and path/filepath documentation; read the OWASP Go guidance",checkpoint:l('Compare []byte("a") with []byte("a") using subtle.ConstantTimeCompare and print true.',`package main

import "fmt"

func main() {
    // TODO: Compare []byte("a") with []byte("a") using subtle.ConstantTimeCompare and print true.
    fmt.Println("TODO: finish the checkpoint")
}`,"true",["Convert both strings to []byte.","Compare the return value with 1."],`package main

import (
    "crypto/subtle"
    "fmt"
)

func main() {
    fmt.Println(subtle.ConstantTimeCompare([]byte("a"), []byte("a")) == 1)
}`),problem:"god-constant-equal"}),c({id:"god-36-capstone",number:36,title:"Capstone: a service with seams",summary:"Compose a repository, service, and HTTP handler; test each seam; and shut the process down without abandoning in-flight work.",tags:["Capstone","Architecture","HTTP","Shutdown","Testing"],objectives:["Wire a small service from a repository, a domain service, and an HTTP handler.","Test the seams with in-memory fakes and httptest.","Design a graceful shutdown that cancels work and releases resources."],body:[e("The capstone is not a new language feature; it is the composition of everything before it. A repository owns storage and returns domain values or domain errors. A service owns policy: validation, authorization, transactions, and orchestration. A handler owns transport: decoding, status codes, headers, and logging. The dependency arrows point inward: handler -> service -> repository interface, and the domain does not import net/http or database/sql. Each seam is testable on its own, and the whole can be exercised through a handler with a fake repository."),e("Start with the contract. Define the smallest interface the service needs, such as `Get(ctx, id) (User, error)`. Define domain errors for not found, conflict, and validation. Write the service against those, with a fake in tests. Then write the handler and map errors to status codes. Finally, wire the real repository in main. This order keeps the domain independent and makes failures easy to locate: a handler test failure is transport, a service test failure is policy, a repository integration failure is storage."),n(String.raw`package main

import (
    "context"
    "encoding/json"
    "errors"
    "fmt"
    "net/http"
    "net/http/httptest"
)

var ErrNotFound = errors.New("not found")

type User struct {
    ID   int    `+`\`json:"id"\`
    Name string \`json:"name"\`
}

type Store interface{ Get(context.Context, int) (User, error) }

type MemoryStore map[int]User

func (m MemoryStore) Get(_ context.Context, id int) (User, error) {
    user, ok := m[id]
    if !ok {
        return User{}, ErrNotFound
    }
    return user, nil
}

type Service struct{ store Store }

func (s Service) Get(ctx context.Context, id int) (User, error) {
    return s.store.Get(ctx, id)
}

func handler(service Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        var id int
        fmt.Sscanf(r.URL.Query().Get("id"), "%d", &id)
        user, err := service.Get(r.Context(), id)
        if errors.Is(err, ErrNotFound) {
            http.Error(w, "not found", http.StatusNotFound)
            return
        }
        if err != nil {
            http.Error(w, "internal error", http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        json.NewEncoder(w).Encode(user)
    }
}

func main() {
    service := Service{store: MemoryStore{7: {ID: 7, Name: "ada"}}}
    recorder := httptest.NewRecorder()
    handler(service)(recorder, httptest.NewRequest(http.MethodGet, "/?id=7", nil))
    fmt.Println(recorder.Code, recorder.Body.String())
}`,"Step 1 \u2014 the smallest seam: the handler depends on the service, the service depends on a small Store interface, and the in-memory store is a test seam. The next example grows this same seam with routes, validation, and a POST path."),e("Graceful shutdown is part of the service contract. On SIGINT or SIGTERM, stop accepting new requests, let in-flight requests finish within a deadline, cancel background work, and close the database. `http.Server.Shutdown(ctx)` closes listeners and waits for active connections. The context passed to Shutdown should have its own timeout; if it expires, close the server forcefully. Do not call `os.Exit` from a signal handler before cleanup; coordinate through a channel or a context and let main return."),n(String.raw`package main

import (
    "context"
    "fmt"
    "net/http"
    "time"
)

func main() {
    server := &http.Server{Addr: "127.0.0.1:0", Handler: http.NewServeMux()}
    ctx, cancel := context.WithTimeout(context.Background(), time.Second)
    defer cancel()
    if err := server.Shutdown(ctx); err != nil {
        fmt.Println("shutdown:", err)
        return
    }
    fmt.Println("stopped")
}`,"Shutdown on a server that was never started returns nil after closing listeners. In production it waits for in-flight requests up to the context deadline."),e("The complete project lives in `examples/go-deep-capstone`: a runnable module with `go.mod`, a memory store, a service, an HTTP transport, handler tests, and a server with graceful shutdown. The snippets below are the reading path through that project, not a substitute for it. Run `go test ./...` in the project before changing anything, then keep the tests green as you add a SQL store or an authentication seam."),e("The capstone has a spine that runs through Stage 6. Seminar 31 supplies reflection for configuration and validation metadata. Seminar 32 supplies the unsafe boundary you must keep out of the domain. Seminar 33 supplies generic containers for pagination and caching. Seminar 34 supplies benchmarks and profiles that justify a change. Seminar 35 supplies the security boundary: validation, encoding, secrets, and path checks. Seminar 36 assembles those pieces into one service and refuses to let any seam leak into another. If a stage produced no artifact that survives into the capstone, that stage was a tour, not a build."),C("text",String.raw`cmd/server/main.go
internal/user/user.go        domain types and errors
internal/user/service.go     policy and validation
internal/user/store.go       Store interface and SQL implementation
internal/user/http.go        routes, decoding, status mapping
internal/user/http_test.go   handler tests with a fake store
internal/platform/config.go  environment parsing and validation
internal/platform/log.go     request IDs and structured logs
deploy/Dockerfile
Makefile`,"A small layout with one dependency direction: http -> service -> Store. The domain package does not import net/http, database/sql, or the platform packages."),n(String.raw`package main

import (
    "context"
    "encoding/json"
    "errors"
    "fmt"
    "net/http"
    "net/http/httptest"
    "strconv"
    "strings"
)

var (
    ErrNotFound = errors.New("not found")
    ErrInvalid  = errors.New("invalid")
)

type User struct {
    ID   int    `+`\`json:"id"\`
    Name string \`json:"name"\`
}

type Store interface {
    Get(context.Context, int) (User, error)
    Create(context.Context, string) (User, error)
    List(context.Context) ([]User, error)
}

type MemoryStore struct {
    users map[int]User
    next  int
}

func NewMemoryStore() *MemoryStore {
    return &MemoryStore{users: map[int]User{}, next: 1}
}

func (m *MemoryStore) Get(_ context.Context, id int) (User, error) {
    user, ok := m.users[id]
    if !ok {
        return User{}, ErrNotFound
    }
    return user, nil
}

func (m *MemoryStore) Create(_ context.Context, name string) (User, error) {
    user := User{ID: m.next, Name: name}
    m.users[user.ID] = user
    m.next++
    return user, nil
}

func (m *MemoryStore) List(context.Context) ([]User, error) {
    users := make([]User, 0, len(m.users))
    for _, user := range m.users {
        users = append(users, user)
    }
    return users, nil
}

type Service struct{ store Store }

func (s Service) Create(ctx context.Context, name string) (User, error) {
    name = strings.TrimSpace(name)
    if name == "" {
        return User{}, ErrInvalid
    }
    return s.store.Create(ctx, name)
}

func (s Service) Get(ctx context.Context, id int) (User, error) {
    if id <= 0 {
        return User{}, ErrInvalid
    }
    return s.store.Get(ctx, id)
}

func handler(service Service) http.Handler {
    mux := http.NewServeMux()
    mux.HandleFunc("GET /users/{id}", func(w http.ResponseWriter, r *http.Request) {
        id, err := strconv.Atoi(r.PathValue("id"))
        if err != nil {
            http.Error(w, "invalid id", http.StatusBadRequest)
            return
        }
        user, err := service.Get(r.Context(), id)
        switch {
        case errors.Is(err, ErrNotFound):
            http.Error(w, "not found", http.StatusNotFound)
        case errors.Is(err, ErrInvalid):
            http.Error(w, "invalid id", http.StatusBadRequest)
        case err != nil:
            http.Error(w, "internal error", http.StatusInternalServerError)
        default:
            w.Header().Set("Content-Type", "application/json")
            json.NewEncoder(w).Encode(user)
        }
    })
    mux.HandleFunc("POST /users", func(w http.ResponseWriter, r *http.Request) {
        var input struct {
            Name string \`json:"name"\`
        }
        if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
            http.Error(w, "invalid JSON", http.StatusBadRequest)
            return
        }
        user, err := service.Create(r.Context(), input.Name)
        if errors.Is(err, ErrInvalid) {
            http.Error(w, "name is required", http.StatusBadRequest)
            return
        }
        if err != nil {
            http.Error(w, "internal error", http.StatusInternalServerError)
            return
        }
        w.Header().Set("Content-Type", "application/json")
        w.WriteHeader(http.StatusCreated)
        json.NewEncoder(w).Encode(user)
    })
    return mux
}

func main() {
    service := Service{store: NewMemoryStore()}
    recorder := httptest.NewRecorder()
    request := httptest.NewRequest(http.MethodPost, "/users", strings.NewReader(\`{"name":"ada"}\`))
    handler(service).ServeHTTP(recorder, request)
    fmt.Println(recorder.Code, strings.TrimSpace(recorder.Body.String()))
}`,"Step 2 \u2014 the same seam as a full service: method-aware routes, separated validation, domain error mapping, and a 201 response. The same Service works against a SQL store because the Store interface is the only dependency."),C("go",String.raw`package main

import (
    "context"
    "net/http"
    "net/http/httptest"
    "strings"
    "testing"
)

type fakeStore struct {
    user User
    err  error
}

func (f fakeStore) Get(context.Context, int) (User, error) { return f.user, f.err }
func (f fakeStore) Create(context.Context, string) (User, error) { return f.user, f.err }
func (f fakeStore) List(context.Context) ([]User, error) { return nil, f.err }

func TestGetNotFound(t *testing.T) {
    recorder := httptest.NewRecorder()
    request := httptest.NewRequest(http.MethodGet, "/users/7", nil)
    handler(Service{store: fakeStore{err: ErrNotFound}}).ServeHTTP(recorder, request)
    if recorder.Code != http.StatusNotFound {
        t.Fatalf("got %d, want 404", recorder.Code)
    }
}

func TestCreateRejectsBlankName(t *testing.T) {
    body := strings.NewReader(`+`\`{"name":"   "}\`)
    recorder := httptest.NewRecorder()
    request := httptest.NewRequest(http.MethodPost, "/users", body)
    handler(Service{store: fakeStore{}}).ServeHTTP(recorder, request)
    if recorder.Code != http.StatusBadRequest {
        t.Fatalf("got %d, want 400", recorder.Code)
    }
}`,"Transport tests force the failure paths without a database. The fake store makes not-found and validation deterministic, and the assertions are about status codes rather than log text.","Go test"),e("Shutdown, observability, and tests are not appendix material; they are acceptance criteria for the capstone. A service that cannot drain, cannot explain a failed request, and cannot test a seam is a prototype. The finished artifact has a runbook that names the health signal, the drain deadline, the error taxonomy, and the one command that reproduces the build. That is the standard the whole course has been building toward."),e("Observability closes the loop. Give each request an ID, log the route, status, and duration, count requests and errors, and record a latency histogram. On shutdown, log the reason and whether the drain completed. A runbook should say what to check when the service is slow, erroring, or failing to start. The capstone is not \u201Cfinished\u201D when it compiles; it is finished when an operator can diagnose it and a new contributor can test it."),e("The final review is a set of questions. Can I replace the store without touching the handler? Can I test the service without a network? Does every goroutine have an owner and an exit? Are errors categorized and mapped once? Are secrets absent from logs? Is the build reproducible and versioned? Can I explain the transaction boundary? If the answer to any is no, that is the next seminar, not a reason to add another abstraction. Depth is the ability to answer the next question, not the number of layers."),d(String.raw`package main

import "fmt"

type Reader interface{ Read() string }
type Writer interface{ Write(string) }

type Service struct{}

func (Service) Read() string { return "ok" }

func main() {
    var w Writer = Service{}
    fmt.Println(w)
}`,"compile error: Service does not implement Writer (missing method Write). A type must satisfy the entire interface; implementing part of it is not enough."),s("The capstone thread","Return to one small service you already understand and add the seams deliberately: a repository interface, a service with policy, a handler with status mapping, a fake for tests, structured logs, a graceful shutdown, and a reproducible build. Do not add a framework to avoid design. The goal is to be able to point at each boundary and say what it owns, what it promises, and how it fails. That is the difference between a demo and a system.","note"),t("Which layer should choose an HTTP status code?",["Repository","Service","HTTP handler","Database driver"],2,"Transport status belongs to the handler; the domain exposes categories and errors."),t("What does http.Server.Shutdown do?",["Kills all connections immediately","Stops accepting new requests and waits for in-flight work until the context ends","Deletes the listener","Restarts the server"],1,"Shutdown closes listeners and waits for active connections, bounded by the context."),t("Why test the service with a fake store?",["To avoid all testing","To test policy without a database and control failure cases","To make the build faster","To satisfy the compiler"],1,"A fake isolates the seam and lets the test force not-found and error paths deterministically."),o("Deep Lab \xB7 Map not found to 404","Build a handler with a service whose Store returns ErrNotFound, call it with httptest, and print `404`.",`package main

import "fmt"

func main() {
    // TODO: Build a handler with a service whose Store returns ErrNotFound, call it with httptest, and print '404'.
    fmt.Println("TODO: finish the lab")
}`,"404",["The store returns ErrNotFound.","The handler maps it to http.StatusNotFound."],`package main

import (
    "context"
    "errors"
    "fmt"
    "net/http"
    "net/http/httptest"
)

var ErrNotFound = errors.New("not found")

type User struct{ ID int }
type Store interface{ Get(context.Context, int) (User, error) }
type Missing struct{}
func (Missing) Get(context.Context, int) (User, error) { return User{}, ErrNotFound }

type Service struct{ store Store }
func (s Service) Get(ctx context.Context, id int) (User, error) { return s.store.Get(ctx, id) }

func handler(s Service) http.HandlerFunc {
    return func(w http.ResponseWriter, r *http.Request) {
        _, err := s.Get(r.Context(), 7)
        if errors.Is(err, ErrNotFound) {
            w.WriteHeader(http.StatusNotFound)
            return
        }
        w.WriteHeader(http.StatusOK)
    }
}

func main() {
    recorder := httptest.NewRecorder()
    handler(Service{store: Missing{}})(recorder, httptest.NewRequest(http.MethodGet, "/", nil))
    fmt.Println(recorder.Code)
}`,"The store owns absence, the service passes the category through, and the handler owns the status. Each seam has one job, which is what makes the whole testable.")],underHood:"The HTTP server owns a listener, a connection pool, and per-request goroutines. Shutdown closes the listener and waits for active handlers; hijacked connections and long-lived streams need separate handling. A repository interface is a compile-time seam; the concrete store is chosen in main. Context cancellation flows from the request through the service to the driver. The process exits 0 on a clean shutdown and nonzero on a startup or fatal error.",compare:"Rails and Django provide a full MVC stack with conventions for all three layers; Spring wires them with a container; Axum and Actix use typed extractors and explicit state. Go leaves composition to you: small interfaces, constructors, and main. The result is more wiring code and fewer magical conventions, with boundaries you can see and test.",retrieval:{prompt:"A request is in flight when SIGTERM arrives. Describe the shutdown sequence and what happens if it exceeds the deadline.",answer:"The signal handler cancels the process context and calls server.Shutdown with a drain deadline. Shutdown stops accepting new connections and waits for active handlers to return. Background workers observe the same context and stop. If the deadline expires, Shutdown returns an error; the process closes the server and exits nonzero. In-flight requests that cannot finish are terminated by process exit, so the drain deadline should match the service\u2019s latency budget.",hint:"Stop accepting, drain, cancel background work, then force close."},drill:["Draw the handler -> service -> repository dependency graph and mark the interfaces.","Write a fake store that returns ErrNotFound and test the 404 mapping.","Add request IDs and a duration log to the handler.","Implement a shutdown with a drain deadline and a background worker cancellation."],agenda:["Minutes 0\u201320: run the capstone handler and trace the request through each seam.","Minutes 20\u201345: add a validation error and map it to 400.","Minutes 45\u201370: write a fake store and test success and not-found.","Minutes 70\u201395: solve route-status and test the mapping table.","Minutes 95\u2013120: answer the retrieval prompt and write a one-page runbook for the service."],book:"chapters 1.7, 5.4, and 11.1; review the http.Server, context, and database/sql documentation",checkpoint:l("Map an `ErrNotFound` from a service to status 404 in a handler and print the recorder code.",`package main

import "fmt"

func main() {
    // TODO: Map an 'ErrNotFound' from a service to status 404 in a handler and print the recorder code.
    fmt.Println("TODO: finish the checkpoint")
}`,"404",["Use errors.Is with the sentinel.","Write the status before any body."],`package main

import (
    "errors"
    "fmt"
    "net/http"
    "net/http/httptest"
)

var ErrNotFound = errors.New("not found")

func handler(w http.ResponseWriter, r *http.Request) {
    err := ErrNotFound
    if errors.Is(err, ErrNotFound) {
        w.WriteHeader(http.StatusNotFound)
    }
}

func main() {
    recorder := httptest.NewRecorder()
    handler(recorder, httptest.NewRequest(http.MethodGet, "/", nil))
    fmt.Println(recorder.Code)
}`),problem:"god-route-status"})];var Q=[a({language:"go",id:"god-module-path",title:"Make an import path relative to its module",statement:"Given a module path and an import path that starts with that module, return the portion after the module prefix and its trailing slash. If the import path does not start with the module, return it unchanged.",difficulty:"Easy",functionName:"moduleRelative",params:[{name:"module",type:"string"},{name:"importPath",type:"string"}],returns:{type:"string"},tags:["Go","Modules","Strings"],examples:[{input:'module = "example.com/ledger", importPath = "example.com/ledger/internal/store"',output:'"internal/store"'},{input:'module = "example.com/ledger", importPath = "example.com/other"',output:'"example.com/other"'}],constraints:["0 <= module.length, importPath.length <= 1000","The prefix must end at a slash boundary."],hints:['Build the prefix module + "/".',"Use strings.HasPrefix, then slice after the prefix.","Do not treat example.com/ledgerx as a child of example.com/ledger."],explanation:"A module path is a prefix at a path boundary, not an arbitrary string prefix. Checking for the trailing slash prevents ledgerx from matching ledger.",starter:`func moduleRelative(module string, importPath string) string {
    // Write your solution here.
    return ""
}`,solution:`func moduleRelative(module string, importPath string) string {
    prefix := module + "/"
    if len(importPath) > len(prefix) && importPath[:len(prefix)] == prefix {
        return importPath[len(prefix):]
    }
    return importPath
}`,tests:[{args:["example.com/ledger","example.com/ledger/internal/store"],expected:"internal/store"},{args:["example.com/ledger","example.com/ledgerx/store"],expected:"example.com/ledgerx/store"},{args:["example.com/ledger","example.com/other"],expected:"example.com/other"},{args:["m","m/pkg"],expected:"pkg"}]}),a({language:"go",id:"god-clamp-byte",title:"Clamp an integer to a byte",statement:"Return the value clamped into the inclusive range 0 through 255. Negative values become 0; values above 255 become 255.",difficulty:"Easy",functionName:"clampByte",params:[{name:"value",type:"integer"}],returns:{type:"integer"},tags:["Go","Types","Ranges"],examples:[{input:"value = 42",output:"42"},{input:"value = -3",output:"0"},{input:"value = 900",output:"255"}],constraints:["-1,000,000,000 <= value <= 1,000,000,000"],hints:["Check the lower bound first.","Then check the upper bound.","Otherwise return the original value."],explanation:"Clamping is a range policy, not a conversion. A direct byte(value) would wrap or truncate instead of reporting the intended saturation.",starter:`func clampByte(value int) int {
    // Write your solution here.
    return 0
}`,solution:`func clampByte(value int) int {
    if value < 0 {
        return 0
    }
    if value > 255 {
        return 255
    }
    return value
}`,tests:[{args:[42],expected:42},{args:[-3],expected:0},{args:[900],expected:255},{args:[255],expected:255}]}),a({language:"go",id:"god-repeat-text",title:"Repeat with a bounded count",statement:"Return text repeated count times. If count is less than 0 or greater than 1000, return the empty string.",difficulty:"Easy",functionName:"repeatText",params:[{name:"text",type:"string"},{name:"count",type:"integer"}],returns:{type:"string"},tags:["Go","Functions","Strings"],examples:[{input:'text = "go", count = 3',output:'"gogogo"'},{input:'text = "go", count = 0',output:'""'}],constraints:["0 <= text.length <= 100","-1,000,000 <= count <= 1,000,000"],hints:["Return early for invalid counts.","Use strings.Repeat or a loop.","An empty text repeats to an empty string."],explanation:"A bounded repeat avoids allocating an unbounded string. The invalid-count check is part of the function contract.",starter:`func repeatText(text string, count int) string {
    // Write your solution here.
    return ""
}`,solution:`func repeatText(text string, count int) string {
    if count < 0 || count > 1000 {
        return ""
    }
    result := ""
    for i := 0; i < count; i++ {
        result += text
    }
    return result
}`,tests:[{args:["go",3],expected:"gogogo"},{args:["go",0],expected:""},{args:["x",-1],expected:""},{args:["a",3],expected:"aaa"}]}),a({language:"go",id:"god-fizz-count",title:"Count FizzBuzz values",statement:"Count the integers from 1 through n that are divisible by 3 or 5. Return the count.",difficulty:"Easy",functionName:"fizzCount",params:[{name:"n",type:"integer"}],returns:{type:"integer"},tags:["Go","Control flow","Loops"],examples:[{input:"n = 5",output:"2"},{input:"n = 15",output:"7"}],constraints:["0 <= n <= 1,000,000"],hints:["Count each number once even if it is divisible by both.","Use a single loop and one condition with ||.","Return 0 for n <= 0."],explanation:"A single condition with logical OR counts each qualifying number exactly once, avoiding the double-count bug of two separate counters.",starter:`func fizzCount(n int) int {
    // Write your solution here.
    return 0
}`,solution:`func fizzCount(n int) int {
    count := 0
    for i := 1; i <= n; i++ {
        if i%3 == 0 || i%5 == 0 {
            count++
        }
    }
    return count
}`,tests:[{args:[5],expected:2},{args:[15],expected:7},{args:[0],expected:0},{args:[3],expected:1}]}),a({language:"go",id:"god-safe-index",title:"Safe slice indexing",statement:"Return the value at index when it is a valid index into values. Otherwise return -1.",difficulty:"Easy",functionName:"safeIndex",params:[{name:"values",type:"integer[]"},{name:"index",type:"integer"}],returns:{type:"integer"},tags:["Go","Slices","Errors"],examples:[{input:"values = [4, 7, 9], index = 1",output:"7"},{input:"values = [4, 7, 9], index = 5",output:"-1"}],constraints:["0 <= values.length <= 100000","-1,000,000 <= index <= 1,000,000"],hints:["Check index >= 0 and index < len(values).","Return -1 when the check fails.","Do not recover from a panic."],explanation:"Bounds are validated before indexing. Using recover as control flow hides bugs and is much slower than a range check.",starter:`func safeIndex(values []int, index int) int {
    // Write your solution here.
    return 0
}`,solution:`func safeIndex(values []int, index int) int {
    if index < 0 || index >= len(values) {
        return -1
    }
    return values[index]
}`,tests:[{args:[[4,7,9],1],expected:7},{args:[[4,7,9],5],expected:-1},{args:[[],0],expected:-1},{args:[[1],-1],expected:-1}]}),a({language:"go",id:"god-qualified-symbol",title:"Qualify an exported symbol",statement:'A symbol is exported when its name starts with an uppercase ASCII letter. Return pkg + "." + name for an exported name, and "unexported" otherwise.',difficulty:"Easy",functionName:"qualifySymbol",params:[{name:"pkg",type:"string"},{name:"name",type:"string"}],returns:{type:"string"},tags:["Go","Packages","Strings"],examples:[{input:'pkg = "store", name = "Open"',output:'"store.Open"'},{input:'pkg = "store", name = "close"',output:'"unexported"'}],constraints:["0 <= pkg.length, name.length <= 1000","Export status is ASCII uppercase only."],hints:["Check that name is non-empty.","Compare the first byte with A and Z.","Otherwise return unexported."],explanation:"Go export status is determined by the first character\u2019s case. A qualified exported symbol is package.symbol.",starter:`func qualifySymbol(pkg string, name string) string {
    // Write your solution here.
    return ""
}`,solution:`func qualifySymbol(pkg string, name string) string {
    if len(name) > 0 && name[0] >= 'A' && name[0] <= 'Z' {
        return pkg + "." + name
    }
    return "unexported"
}`,tests:[{args:["store","Open"],expected:"store.Open"},{args:["store","close"],expected:"unexported"},{args:["x",""],expected:"unexported"},{args:["a","Z"],expected:"a.Z"}]}),a({language:"go",id:"god-s1-rotate-left",title:"Rotate a slice left",statement:"Return a new slice rotated left by k positions. A negative k is treated as zero, and k may exceed the length.",difficulty:"Medium",functionName:"rotateLeft",params:[{name:"values",type:"integer[]"},{name:"k",type:"integer"}],returns:{type:"integer[]"},tags:["Go","Slices","Modulo"],examples:[{input:"values = [1, 2, 3, 4], k = 1",output:"[2, 3, 4, 1]"},{input:"values = [], k = 3",output:"[]"}],constraints:["0 <= values.length <= 100000","-1,000,000 <= k <= 1,000,000"],hints:["Normalize k modulo len(values).","Return a copy, not the original backing array.","Guard the empty slice before modulo."],explanation:"Rotation is a cyclic shift. Reducing k modulo the length avoids repeated full rotations and keeps the output independent of the input.",starter:`func rotateLeft(values []int, k int) []int {
    // Write your solution here.
    return nil
}`,solution:`func rotateLeft(values []int, k int) []int {
    result := make([]int, len(values))
    if len(values) == 0 {
        return result
    }
    shift := k % len(values)
    if shift < 0 {
        shift = 0
    }
    for i := range values {
        result[i] = values[(i+shift)%len(values)]
    }
    return result
}`,tests:[{args:[[1,2,3,4],1],expected:[2,3,4,1]},{args:[[1,2,3],4],expected:[2,3,1]},{args:[[],3],expected:[]},{args:[[1,2],-1],expected:[1,2]}]}),a({language:"go",id:"god-s1-token-budget",title:"Sum token budgets",statement:'Lines have the form "tokens=N". Sum every non-negative integer N and ignore malformed lines. Return the total.',difficulty:"Medium",functionName:"tokenBudget",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Go","Parsing","Strings"],examples:[{input:'lines = ["tokens=12", "tokens=x", "other=4", "tokens= 3 "]',output:"15"}],constraints:["0 <= lines.length <= 10000","The total fits in an integer."],hints:['Find the "=" and check the key.',"Trim spaces around the value.","Parse with strconv.Atoi only after the prefix check."],explanation:"Only lines whose key is tokens and whose value parses as a non-negative integer contribute. One pass is O(total text).",starter:`func tokenBudget(lines []string) int {
    // Write your solution here.
    return 0
}`,solution:`func tokenBudget(lines []string) int {
    total := 0
    for _, line := range lines {
        key := ""
        value := ""
        found := false
        for i := 0; i < len(line); i++ {
            if line[i] == '=' {
                key = line[:i]
                value = line[i+1:]
                found = true
                break
            }
        }
        if !found || key != "tokens" {
            continue
        }
        start, end := 0, len(value)
        for start < end && (value[start] == ' ' || value[start] == '\\t') { start++ }
        for end > start && (value[end-1] == ' ' || value[end-1] == '\\t') { end-- }
        n := 0
        valid := start < end
        for i := start; i < end; i++ {
            if value[i] < '0' || value[i] > '9' { valid = false; break }
            n = n*10 + int(value[i]-'0')
        }
        if valid {
            total += n
        }
    }
    return total
}`,tests:[{args:[["tokens=12","tokens=x","other=4","tokens= 3 "]],expected:15},{args:[[]],expected:0},{args:[["tokens=-2","tokens=5"]],expected:5},{args:[["tokens=1","tokens=2"]],expected:3}]}),a({language:"go",id:"god-s1-gcd",title:"Greatest common divisor",statement:"Return the greatest common divisor of two non-negative integers. gcd(0, 0) is 0.",difficulty:"Easy",functionName:"gcd",params:[{name:"a",type:"integer"},{name:"b",type:"integer"}],returns:{type:"integer"},tags:["Go","Numbers","Loops"],examples:[{input:"a = 12, b = 18",output:"6"},{input:"a = 0, b = 7",output:"7"}],constraints:["0 <= a, b <= 1,000,000,000"],hints:["Use the Euclidean algorithm.","While b != 0, replace a, b with b, a%b.","Return a when b is zero."],explanation:"The Euclidean algorithm terminates because the remainder is strictly smaller than the divisor, and it preserves the gcd invariant.",starter:`func gcd(a int, b int) int {
    // Write your solution here.
    return 0
}`,solution:`func gcd(a int, b int) int {
    for b != 0 {
        a, b = b, a%b
    }
    return a
}`,tests:[{args:[12,18],expected:6},{args:[0,7],expected:7},{args:[0,0],expected:0},{args:[17,5],expected:1}]}),a({language:"go",id:"god-s1-isbn",title:"Validate an ISBN-10",statement:"Return true when the text is a valid ISBN-10. Ignore hyphens. The final character may be X, representing 10. A valid ISBN has exactly 10 digits and a weighted sum divisible by 11, using weights 10 down to 1.",difficulty:"Medium",functionName:"validISBN10",params:[{name:"text",type:"string"}],returns:{type:"boolean"},tags:["Go","Strings","Validation"],examples:[{input:'text = "0-306-40615-2"',output:"true"},{input:'text = "0-306-40615-3"',output:"false"}],constraints:["0 <= text.length <= 100","Only digits, hyphens, and a final X or x are considered."],hints:["Collect the non-hyphen characters.","Require exactly 10.","Use 10 for a final X and reject X elsewhere."],explanation:"The ISBN-10 checksum is sum((10-i) * digit_i) modulo 11. Validation is a single pass after filtering hyphens.",starter:`func validISBN10(text string) bool {
    // Write your solution here.
    return false
}`,solution:`func validISBN10(text string) bool {
    digits := make([]int, 0, 10)
    for i := 0; i < len(text); i++ {
        c := text[i]
        if c == '-' {
            continue
        }
        if c == 'X' || c == 'x' {
            if i != len(text)-1 {
                return false
            }
            digits = append(digits, 10)
            continue
        }
        if c < '0' || c > '9' {
            return false
        }
        digits = append(digits, int(c-'0'))
    }
    if len(digits) != 10 {
        return false
    }
    sum := 0
    for i, digit := range digits {
        sum += (10 - i) * digit
    }
    return sum%11 == 0
}`,tests:[{args:["0-306-40615-2"],expected:!0},{args:["0-306-40615-3"],expected:!1},{args:["0306406152"],expected:!0},{args:["123"],expected:!1}]}),a({language:"go",id:"god-s1-score-bucket",title:"Bucket a score",statement:'Return "A" for scores 90 through 100, "B" for 80 through 89, "C" for 70 through 79, and "F" otherwise, including out-of-range values.',difficulty:"Easy",functionName:"scoreBucket",params:[{name:"score",type:"integer"}],returns:{type:"string"},tags:["Go","Control flow","Switch"],examples:[{input:"score = 95",output:'"A"'},{input:"score = 69",output:'"F"'}],constraints:["-1,000,000 <= score <= 1,000,000"],hints:["Check the upper bound first.","Use a switch with boolean cases.","Anything outside 70..100 is F."],explanation:"Ordered comparisons make the bucket boundaries explicit. The default catches invalid scores instead of silently assigning a grade.",starter:`func scoreBucket(score int) string {
    // Write your solution here.
    return ""
}`,solution:`func scoreBucket(score int) string {
    switch {
    case score >= 90 && score <= 100:
        return "A"
    case score >= 80 && score <= 89:
        return "B"
    case score >= 70 && score <= 79:
        return "C"
    default:
        return "F"
    }
}`,tests:[{args:[95],expected:"A"},{args:[80],expected:"B"},{args:[70],expected:"C"},{args:[69],expected:"F"},{args:[101],expected:"F"}]}),a({language:"go",id:"god-s1-binary-gap",title:"Longest binary gap",statement:"Return the length of the longest run of zeros between two 1 bits in the binary representation of a non-negative integer. Return 0 if there is no such run.",difficulty:"Medium",functionName:"binaryGap",params:[{name:"n",type:"integer"}],returns:{type:"integer"},tags:["Go","Bits","Loops"],examples:[{input:"n = 9",output:"2"},{input:"n = 15",output:"0"}],constraints:["0 <= n <= 1,000,000,000"],hints:["Track the previous position of a 1 bit.","Count zeros only after seeing the first 1.","Use n & 1 and n >>= 1."],explanation:"A single pass over the bits tracks the distance since the last 1. The maximum gap is updated when another 1 appears.",starter:`func binaryGap(n int) int {
    // Write your solution here.
    return 0
}`,solution:`func binaryGap(n int) int {
    best := 0
    last := -1
    position := 0
    for n > 0 {
        if n&1 == 1 {
            if last >= 0 && position-last-1 > best {
                best = position - last - 1
            }
            last = position
        }
        n >>= 1
        position++
    }
    return best
}`,tests:[{args:[9],expected:2},{args:[15],expected:0},{args:[0],expected:0},{args:[20],expected:1}]})];var $=[a({language:"go",id:"god-compact-zeros",title:"Compact zeros in place",statement:"Return a new slice with every zero removed and the non-zero values in their original order. The result must not share its backing array with the input.",difficulty:"Easy",functionName:"compactZeros",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Go","Slices","Filtering"],examples:[{input:"values = [0, 3, 0, 5]",output:"[3, 5]"},{input:"values = [0, 0]",output:"[]"}],constraints:["0 <= values.length <= 100000"],hints:["Allocate a result with capacity len(values).","Append only non-zero values.","Do not return values[:0] or reuse the input."],explanation:"Allocating a fresh result guarantees independence. Appending non-zero values preserves order in one pass.",starter:`func compactZeros(values []int) []int {
    // Write your solution here.
    return nil
}`,solution:`func compactZeros(values []int) []int {
    result := make([]int, 0, len(values))
    for _, value := range values {
        if value != 0 {
            result = append(result, value)
        }
    }
    return result
}`,tests:[{args:[[0,3,0,5]],expected:[3,5]},{args:[[0,0]],expected:[]},{args:[[1,2,3]],expected:[1,2,3]},{args:[[]],expected:[]}]}),a({language:"go",id:"god-first-unique",title:"First unique value",statement:"Return the first value that appears exactly once in the slice. Return -1 if every value repeats or the slice is empty.",difficulty:"Medium",functionName:"firstUnique",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Maps","Counting"],examples:[{input:"values = [4, 5, 4, 6]",output:"5"},{input:"values = [2, 2]",output:"-1"}],constraints:["0 <= values.length <= 100000","-1,000,000,000 <= values[i] <= 1,000,000,000"],hints:["Count each value in a map.","Scan the slice again in order.","Return the first value whose count is one."],explanation:"Two passes separate counting from ordering. A map provides O(1) average counts, and the second scan preserves the original order.",starter:`func firstUnique(values []int) int {
    // Write your solution here.
    return -1
}`,solution:`func firstUnique(values []int) int {
    counts := make(map[int]int, len(values))
    for _, value := range values {
        counts[value]++
    }
    for _, value := range values {
        if counts[value] == 1 {
            return value
        }
    }
    return -1
}`,tests:[{args:[[4,5,4,6]],expected:5},{args:[[2,2]],expected:-1},{args:[[]],expected:-1},{args:[[7,7,8,9,8]],expected:9}]}),a({language:"go",id:"god-rune-length",title:"Count runes, not bytes",statement:"Return the number of Unicode code points in the text. Invalid UTF-8 bytes count as one rune each, matching Go range behavior.",difficulty:"Easy",functionName:"runeLength",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Go","Strings","Unicode"],examples:[{input:'text = "g\xF6"',output:"2"},{input:'text = "go"',output:"2"}],constraints:["0 <= text.length <= 100000"],hints:["Range over the string.","Each iteration yields one rune, including the replacement rune for an invalid byte.","Count the iterations."],explanation:"A range over a string decodes UTF-8 and yields one rune per code point; len would count bytes.",starter:`func runeLength(text string) int {
    // Write your solution here.
    return 0
}`,solution:`func runeLength(text string) int {
    count := 0
    for range text {
        count++
    }
    return count
}`,tests:[{args:["g\xF6"],expected:2},{args:["go"],expected:2},{args:[""],expected:0},{args:["\xE9\xE9"],expected:2}]}),a({language:"go",id:"god-rect-area",title:"Rectangle area with a valid zero",statement:"Return width times height when both are non-negative. Return 0 if either dimension is negative.",difficulty:"Easy",functionName:"rectArea",params:[{name:"width",type:"integer"},{name:"height",type:"integer"}],returns:{type:"integer"},tags:["Go","Structs","Methods"],examples:[{input:"width = 3, height = 4",output:"12"},{input:"width = -1, height = 4",output:"0"}],constraints:["-1,000,000 <= width, height <= 1,000,000"],hints:["Validate both dimensions.","Zero is valid and produces zero area.","Multiply only after the check."],explanation:"A rectangle with a zero side has zero area; a negative side is invalid. The function keeps those cases distinct.",starter:`func rectArea(width int, height int) int {
    // Write your solution here.
    return 0
}`,solution:`func rectArea(width int, height int) int {
    if width < 0 || height < 0 {
        return 0
    }
    return width * height
}`,tests:[{args:[3,4],expected:12},{args:[-1,4],expected:0},{args:[0,9],expected:0},{args:[5,5],expected:25}]}),a({language:"go",id:"god-shape-area",title:"Area from a shape descriptor",statement:'Return the area for "rect W H", "square S", or "circle R". Use W*H, S*S, and 3*R*R respectively. Return 0 for an unknown shape or malformed input.',difficulty:"Medium",functionName:"shapeArea",params:[{name:"shape",type:"string"},{name:"a",type:"integer"},{name:"b",type:"integer"}],returns:{type:"integer"},tags:["Go","Interfaces","Parsing"],examples:[{input:'shape = "rect", a = 3, b = 4',output:"12"},{input:'shape = "circle", a = 2, b = 0',output:"12"}],constraints:["0 <= a, b <= 10000","Shapes are lowercase."],hints:["Use a switch on the shape name.","Rectangle uses both dimensions; square and circle use a.","Reject negative dimensions."],explanation:"A switch over the shape name keeps the area formula next to the variant. The unused b is ignored for square and circle, which is part of the descriptor contract.",starter:`func shapeArea(shape string, a int, b int) int {
    // Write your solution here.
    return 0
}`,solution:`func shapeArea(shape string, a int, b int) int {
    if a < 0 || b < 0 {
        return 0
    }
    switch shape {
    case "rect":
        return a * b
    case "square":
        return a * a
    case "circle":
        return 3 * a * a
    default:
        return 0
    }
}`,tests:[{args:["rect",3,4],expected:12},{args:["square",5,0],expected:25},{args:["circle",2,0],expected:12},{args:["triangle",3,4],expected:0}]}),a({language:"go",id:"god-max-of",title:"Maximum of a slice",statement:"Return the largest value in the slice, or 0 when the slice is empty.",difficulty:"Easy",functionName:"maxOf",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Generics","Slices"],examples:[{input:"values = [3, 9, 4]",output:"9"},{input:"values = []",output:"0"}],constraints:["0 <= values.length <= 100000","-1,000,000,000 <= values[i] <= 1,000,000,000"],hints:["Return 0 for an empty slice.","Start with the first element.","Update only when a larger value appears."],explanation:"Starting with the first element handles all-negative slices correctly. A zero sentinel would fail when every value is negative.",starter:`func maxOf(values []int) int {
    // Write your solution here.
    return 0
}`,solution:`func maxOf(values []int) int {
    if len(values) == 0 {
        return 0
    }
    best := values[0]
    for _, value := range values[1:] {
        if value > best {
            best = value
        }
    }
    return best
}`,tests:[{args:[[3,9,4]],expected:9},{args:[[]],expected:0},{args:[[-5,-2,-9]],expected:-2},{args:[[7]],expected:7}]}),a({language:"go",id:"god-s2-pair-sum",title:"First pair with a target sum",statement:"Return the indices of the first pair of distinct elements whose sum equals target, in increasing index order. Return an empty slice if no pair exists.",difficulty:"Medium",functionName:"pairSum",params:[{name:"values",type:"integer[]"},{name:"target",type:"integer"}],returns:{type:"integer[]"},tags:["Go","Maps","Two pointers"],examples:[{input:"values = [2, 7, 11, 15], target = 9",output:"[0, 1]"},{input:"values = [1, 2], target = 9",output:"[]"}],constraints:["0 <= values.length <= 100000","Elements may repeat."],hints:["Store the index of each value seen so far.","For each value, look for target-value.","The first pair in scan order is the answer."],explanation:"A map from value to index gives O(n) expected time. Checking before inserting avoids pairing an element with itself.",starter:`func pairSum(values []int, target int) []int {
    // Write your solution here.
    return nil
}`,solution:`func pairSum(values []int, target int) []int {
    seen := make(map[int]int, len(values))
    for i, value := range values {
        if j, ok := seen[target-value]; ok {
            return []int{j, i}
        }
        if _, ok := seen[value]; !ok {
            seen[value] = i
        }
    }
    return []int{}
}`,tests:[{args:[[2,7,11,15],9],expected:[0,1]},{args:[[1,2],9],expected:[]},{args:[[3,3],6],expected:[0,1]},{args:[[1,5,1,5],6],expected:[0,1]}]}),a({language:"go",id:"god-s2-matrix-diagonal",title:"Sum both diagonals",statement:"Return the sum of the main diagonal and the anti-diagonal of a square matrix. The center element of an odd-sized matrix is counted once. Return 0 for an empty matrix.",difficulty:"Medium",functionName:"diagonalSum",params:[{name:"matrix",type:"integer[][]"}],returns:{type:"integer"},tags:["Go","Slices","Matrices"],examples:[{input:"matrix = [[1, 2], [3, 4]]",output:"10"},{input:"matrix = [[5]]",output:"5"}],constraints:["0 <= matrix.length <= 1000","Every row has the same length as the matrix."],hints:["The main diagonal is matrix[i][i].","The anti-diagonal is matrix[i][n-1-i].","Skip the center a second time when n is odd."],explanation:"An index loop visits both diagonals at once. The center is the only cell where the indices coincide, so it is counted once.",starter:`func diagonalSum(matrix [][]int) int {
    // Write your solution here.
    return 0
}`,solution:`func diagonalSum(matrix [][]int) int {
    n := len(matrix)
    total := 0
    for i := 0; i < n; i++ {
        total += matrix[i][i]
        if i != n-1-i {
            total += matrix[i][n-1-i]
        }
    }
    return total
}`,tests:[{args:[[[1,2],[3,4]]],expected:10},{args:[[[5]]],expected:5},{args:[[]],expected:0},{args:[[[1,2,3],[4,5,6],[7,8,9]]],expected:25}]}),a({language:"go",id:"god-s2-caesar",title:"Caesar shift ASCII letters",statement:"Shift each ASCII letter by k positions, wrapping within its case. Leave every other character unchanged. A negative k shifts left.",difficulty:"Medium",functionName:"caesar",params:[{name:"text",type:"string"},{name:"k",type:"integer"}],returns:{type:"string"},tags:["Go","Strings","Bytes"],examples:[{input:'text = "Az", k = 1',output:'"Ba"'},{input:'text = "abc", k = -1',output:'"zab"'}],constraints:["0 <= text.length <= 100000","-1,000,000 <= k <= 1,000,000"],hints:["Normalize k modulo 26, including negatives.","Handle uppercase and lowercase separately.","Copy non-letters unchanged."],explanation:"A Caesar shift is modular arithmetic over a 26-letter alphabet. Normalizing the shift once keeps the per-character math simple.",starter:`func caesar(text string, k int) string {
    // Write your solution here.
    return ""
}`,solution:`func caesar(text string, k int) string {
    shift := k % 26
    if shift < 0 {
        shift += 26
    }
    result := make([]byte, len(text))
    for i := 0; i < len(text); i++ {
        c := text[i]
        switch {
        case c >= 'a' && c <= 'z':
            result[i] = byte('a' + (int(c-'a')+shift)%26)
        case c >= 'A' && c <= 'Z':
            result[i] = byte('A' + (int(c-'A')+shift)%26)
        default:
            result[i] = c
        }
    }
    return string(result)
}`,tests:[{args:["Az",1],expected:"Ba"},{args:["abc",-1],expected:"zab"},{args:["a b!",2],expected:"c d!"},{args:["xyz",3],expected:"abc"}]}),a({language:"go",id:"god-s2-mode",title:"Mode with a deterministic tie-break",statement:"Return the most frequent value. If several values tie, return the smallest one. Return 0 for an empty slice.",difficulty:"Medium",functionName:"mode",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Maps","Ties"],examples:[{input:"values = [3, 1, 3, 2, 2]",output:"2"},{input:"values = [5, 4]",output:"4"}],constraints:["0 <= values.length <= 100000"],hints:["Count frequencies first.","Track the best count and the best value.","On a tie, prefer the smaller value."],explanation:"The tie-break is a second comparison, not a property of map iteration. A deterministic rule makes the result stable.",starter:`func mode(values []int) int {
    // Write your solution here.
    return 0
}`,solution:`func mode(values []int) int {
    if len(values) == 0 {
        return 0
    }
    counts := make(map[int]int, len(values))
    for _, value := range values {
        counts[value]++
    }
    bestValue := values[0]
    bestCount := counts[bestValue]
    for value, count := range counts {
        if count > bestCount || (count == bestCount && value < bestValue) {
            bestCount = count
            bestValue = value
        }
    }
    return bestValue
}`,tests:[{args:[[3,1,3,2,2]],expected:2},{args:[[5,4]],expected:4},{args:[[7]],expected:7},{args:[[2,2,1,1,0]],expected:1}]}),a({language:"go",id:"god-s2-chunk",title:"Chunk a slice",statement:"Split the values into consecutive chunks of at most size elements. The final chunk may be shorter. Return an empty slice when size is not positive or values is empty.",difficulty:"Medium",functionName:"chunk",params:[{name:"values",type:"integer[]"},{name:"size",type:"integer"}],returns:{type:"integer[][]"},tags:["Go","Slices","Nested slices"],examples:[{input:"values = [1, 2, 3, 4, 5], size = 2",output:"[[1, 2], [3, 4], [5]]"},{input:"values = [], size = 2",output:"[]"}],constraints:["0 <= values.length <= 100000","-1,000,000 <= size <= 1,000,000"],hints:["Return early for size <= 0.","Use a loop that advances by size.","Clamp the end index to len(values)."],explanation:"Each chunk is a slice of the original values. The result is a slice of headers, so the chunks share the input backing array.",starter:`func chunk(values []int, size int) [][]int {
    // Write your solution here.
    return nil
}`,solution:`func chunk(values []int, size int) [][]int {
    result := [][]int{}
    if size <= 0 {
        return result
    }
    for start := 0; start < len(values); start += size {
        end := start + size
        if end > len(values) {
            end = len(values)
        }
        result = append(result, values[start:end])
    }
    return result
}`,tests:[{args:[[1,2,3,4,5],2],expected:[[1,2],[3,4],[5]]},{args:[[],2],expected:[]},{args:[[1,2,3],5],expected:[[1,2,3]]},{args:[[1,2],0],expected:[]}]}),a({language:"go",id:"god-s2-compress",title:"Run-length compress text",statement:'Compress runs of the same byte into the byte followed by its run length, for example "aab" becomes "a2b1". Always include the count.',difficulty:"Medium",functionName:"compress",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Go","Strings","Runs"],examples:[{input:'text = "aab"',output:'"a2b1"'},{input:'text = ""',output:'""'}],constraints:["0 <= text.length <= 100000","Text is ASCII for this problem."],hints:["Track the current byte and its count.","Flush when the byte changes.","Flush the final run after the loop."],explanation:"A run-length encoder needs one pending run and a flush operation. The count is decimal text, so a run longer than 9 produces multiple digits.",starter:`func compress(text string) string {
    // Write your solution here.
    return ""
}`,solution:`func compress(text string) string {
    if len(text) == 0 {
        return ""
    }
    result := make([]byte, 0, len(text)*2)
    current := text[0]
    count := 1
    flush := func() {
        result = append(result, current)
        digits := ""
        n := count
        for n > 0 {
            digits = string(byte('0'+n%10)) + digits
            n /= 10
        }
        result = append(result, digits...)
    }
    for i := 1; i < len(text); i++ {
        if text[i] == current {
            count++
        } else {
            flush()
            current = text[i]
            count = 1
        }
    }
    flush()
    return string(result)
}`,tests:[{args:["aab"],expected:"a2b1"},{args:[""],expected:""},{args:["aaa"],expected:"a3"},{args:["ab"],expected:"a1b1"}]})];var X=[a({language:"go",id:"god-swap-ends",title:"Swap the ends of a slice",statement:"Return a new slice with the first and last values swapped. A slice with fewer than two values is returned unchanged as a new slice.",difficulty:"Easy",functionName:"swapEnds",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Go","Pointers","Slices"],examples:[{input:"values = [1, 2, 3]",output:"[3, 2, 1]"},{input:"values = [7]",output:"[7]"}],constraints:["0 <= values.length <= 100000"],hints:["Copy the input first.","Return the copy for short slices.","Swap indexes 0 and len-1."],explanation:"Copying separates the result from the caller\u2019s backing array. The swap is a single assignment pair, not a pointer trick.",starter:`func swapEnds(values []int) []int {
    // Write your solution here.
    return nil
}`,solution:`func swapEnds(values []int) []int {
    result := make([]int, len(values))
    copy(result, values)
    if len(result) >= 2 {
        result[0], result[len(result)-1] = result[len(result)-1], result[0]
    }
    return result
}`,tests:[{args:[[1,2,3]],expected:[3,2,1]},{args:[[7]],expected:[7]},{args:[[]],expected:[]},{args:[[1,2]],expected:[2,1]}]}),a({language:"go",id:"god-describe-embedded",title:"Describe an embedded identity",statement:'Return "name=<name> id=<id>" for the given values.',difficulty:"Easy",functionName:"describeEmbedded",params:[{name:"name",type:"string"},{name:"id",type:"integer"}],returns:{type:"string"},tags:["Go","Composition","Strings"],examples:[{input:'name = "ada", id = 7',output:'"name=ada id=7"'},{input:'name = "", id = 0',output:'"name= id=0"'}],constraints:["0 <= name.length <= 1000","-1,000,000 <= id <= 1,000,000"],hints:["Build the string in the required order.","Use strconv.Itoa or a small integer formatter.","Keep the space between the two fields."],explanation:"Promoted fields behave like fields of the outer struct. This problem fixes the presentation contract independently of the embedding mechanism.",starter:`func describeEmbedded(name string, id int) string {
    // Write your solution here.
    return ""
}`,solution:`func describeEmbedded(name string, id int) string {
    return "name=" + name + " id=" + itoa(id)
}

func itoa(n int) string {
    if n == 0 {
        return "0"
    }
    negative := n < 0
    if negative {
        n = -n
    }
    digits := ""
    for n > 0 {
        digits = string(byte('0'+n%10)) + digits
        n /= 10
    }
    if negative {
        return "-" + digits
    }
    return digits
}`,tests:[{args:["ada",7],expected:"name=ada id=7"},{args:["",0],expected:"name= id=0"},{args:["x",-2],expected:"name=x id=-2"},{args:["go",42],expected:"name=go id=42"}]}),a({language:"go",id:"god-classify-error",title:"Classify a domain error",statement:'Return "404" when the text contains "not found", "400" when it contains "invalid", "409" when it contains "conflict", and "500" otherwise. Check in that order.',difficulty:"Easy",functionName:"classifyError",params:[{name:"message",type:"string"}],returns:{type:"string"},tags:["Go","Errors","Strings"],examples:[{input:'message = "load user: not found"',output:'"404"'},{input:'message = "invalid email"',output:'"400"'}],constraints:["0 <= message.length <= 10000"],hints:["Use strings.Contains or a manual substring search.","The order matters if a message contains two categories.","Return 500 only after all checks fail."],explanation:"A classifier maps a category to a transport code. The fixed order is part of the contract; a message containing both \u201Cnot found\u201D and \u201Cinvalid\u201D maps to 404.",starter:`func classifyError(message string) string {
    // Write your solution here.
    return "500"
}`,solution:`func classifyError(message string) string {
    if contains(message, "not found") {
        return "404"
    }
    if contains(message, "invalid") {
        return "400"
    }
    if contains(message, "conflict") {
        return "409"
    }
    return "500"
}

func contains(text, part string) bool {
    if len(part) == 0 { return true }
    for i := 0; i+len(part) <= len(text); i++ {
        match := true
        for j := 0; j < len(part); j++ {
            if text[i+j] != part[j] { match = false; break }
        }
        if match { return true }
    }
    return false
}`,tests:[{args:["load user: not found"],expected:"404"},{args:["invalid email"],expected:"400"},{args:["conflict: ada"],expected:"409"},{args:["boom"],expected:"500"}]}),a({language:"go",id:"god-pass-rate",title:"Pass rate as a fraction",statement:"Scores are integers. Return the fraction of scores that are at least 60, as a double between 0 and 1. Return 0 for an empty slice.",difficulty:"Easy",functionName:"passRate",params:[{name:"scores",type:"integer[]"}],returns:{type:"double"},tags:["Go","Testing","Floats"],examples:[{input:"scores = [50, 60, 90]",output:"0.6666666666666666"},{input:"scores = []",output:"0"}],constraints:["0 <= scores.length <= 100000"],hints:["Count passes in one loop.","Divide by float64(len(scores)).","Guard the empty slice before dividing."],explanation:"The pass rate is a ratio of counts. Converting only at the division avoids integer truncation.",starter:`func passRate(scores []int) float64 {
    // Write your solution here.
    return 0
}`,solution:`func passRate(scores []int) float64 {
    if len(scores) == 0 {
        return 0
    }
    passed := 0
    for _, score := range scores {
        if score >= 60 {
            passed++
        }
    }
    return float64(passed) / float64(len(scores))
}`,tests:[{args:[[50,60,90]],expected:.6666666666666666},{args:[[]],expected:0},{args:[[60,70]],expected:1},{args:[[10,20]],expected:0}]}),a({language:"go",id:"god-canonical-import",title:"Canonicalize an import path",statement:"Trim trailing slashes from the path and collapse repeated internal slashes to one. Preserve a leading slash if present.",difficulty:"Easy",functionName:"canonicalImport",params:[{name:"path",type:"string"}],returns:{type:"string"},tags:["Go","Modules","Strings"],examples:[{input:'path = "example.com//ledger//store/"',output:'"example.com/ledger/store"'},{input:'path = "/internal//x"',output:'"/internal/x"'}],constraints:["0 <= path.length <= 10000"],hints:["Walk the bytes once.","Keep at most one slash in a row.","Drop trailing slashes."],explanation:"A single pass with a previous-byte check produces a canonical path without allocating intermediate slices.",starter:`func canonicalImport(path string) string {
    // Write your solution here.
    return ""
}`,solution:`func canonicalImport(path string) string {
    result := make([]byte, 0, len(path))
    for i := 0; i < len(path); i++ {
        c := path[i]
        if c == '/' && len(result) > 0 && result[len(result)-1] == '/' {
            continue
        }
        result = append(result, c)
    }
    for len(result) > 0 && result[len(result)-1] == '/' {
        result = result[:len(result)-1]
    }
    return string(result)
}`,tests:[{args:["example.com//ledger//store/"],expected:"example.com/ledger/store"},{args:["/internal//x"],expected:"/internal/x"},{args:["a/"],expected:"a"},{args:[""],expected:""}]}),a({language:"go",id:"god-json-kind",title:"Classify a JSON value by its first token",statement:'Skip leading ASCII whitespace and return "object" for {, "array" for [, "string" for ", "boolean" for t or f, "null" for n, "number" for a digit or minus, and "invalid" otherwise.',difficulty:"Easy",functionName:"jsonKind",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Go","JSON","Parsing"],examples:[{input:'text = "  {"a":1}"',output:'"object"'},{input:'text = "true"',output:'"boolean"'}],constraints:["0 <= text.length <= 100000"],hints:["Skip spaces, tabs, newlines, and carriage returns.","Inspect only the first non-space byte.","Return invalid for an empty or unrecognized start."],explanation:"The first token determines the JSON value kind. This is a lexer-level check, not full validation.",starter:`func jsonKind(text string) string {
    // Write your solution here.
    return "invalid"
}`,solution:`func jsonKind(text string) string {
    i := 0
    for i < len(text) && (text[i] == ' ' || text[i] == '\\t' || text[i] == '\\n' || text[i] == '\\r') {
        i++
    }
    if i == len(text) {
        return "invalid"
    }
    switch text[i] {
    case '{': return "object"
    case '[': return "array"
    case '"': return "string"
    case 't', 'f': return "boolean"
    case 'n': return "null"
    }
    if text[i] == '-' || (text[i] >= '0' && text[i] <= '9') {
        return "number"
    }
    return "invalid"
}`,tests:[{args:['  {"a":1}'],expected:"object"},{args:["true"],expected:"boolean"},{args:[" -2.5"],expected:"number"},{args:["null"],expected:"null"},{args:["x"],expected:"invalid"}]}),a({language:"go",id:"god-s3-dedupe",title:"Dedupe while preserving order",statement:"Return a new slice containing the first occurrence of each value, in original order.",difficulty:"Easy",functionName:"dedupe",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Go","Maps","Slices"],examples:[{input:"values = [3, 1, 3, 2, 1]",output:"[3, 1, 2]"},{input:"values = []",output:"[]"}],constraints:["0 <= values.length <= 100000"],hints:["Track seen values in a map.","Append only the first occurrence.","Allocate the result once."],explanation:"A set plus the original scan preserves first-occurrence order, which a map iteration cannot guarantee.",starter:`func dedupe(values []int) []int {
    // Write your solution here.
    return nil
}`,solution:`func dedupe(values []int) []int {
    seen := make(map[int]bool, len(values))
    result := make([]int, 0, len(values))
    for _, value := range values {
        if !seen[value] {
            seen[value] = true
            result = append(result, value)
        }
    }
    return result
}`,tests:[{args:[[3,1,3,2,1]],expected:[3,1,2]},{args:[[]],expected:[]},{args:[[1,1,1]],expected:[1]},{args:[[1,2,3]],expected:[1,2,3]}]}),a({language:"go",id:"god-s3-quote",title:"Quote a string with escapes",statement:"Wrap the text in double quotes and escape backslashes and double quotes with a backslash. Leave other bytes unchanged.",difficulty:"Medium",functionName:"quoteText",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Go","Strings","Escaping"],examples:[{input:'text = "a\\"b"',output:'"\\"a\\\\\\"b\\""'},{input:'text = "go"',output:'"\\"go\\""'}],constraints:["0 <= text.length <= 100000"],hints:["Start with a quote byte.","Escape backslash before quote so the output is deterministic.","End with a quote byte."],explanation:"Escaping is a sink-specific encoding. This quoted form is suitable for a JSON-like string, not for HTML or SQL.",starter:`func quoteText(text string) string {
    // Write your solution here.
    return ""
}`,solution:`func quoteText(text string) string {
    result := make([]byte, 0, len(text)+2)
    result = append(result, '"')
    for i := 0; i < len(text); i++ {
        if text[i] == '\\\\' || text[i] == '"' {
            result = append(result, '\\\\')
        }
        result = append(result, text[i])
    }
    result = append(result, '"')
    return string(result)
}`,tests:[{args:['a"b'],expected:'"a\\"b"'},{args:["go"],expected:'"go"'},{args:[""],expected:'""'},{args:["a\\b"],expected:'"a\\\\b"'}]}),a({language:"go",id:"god-s3-semver-compare",title:"Compare two semantic versions",statement:"Compare versions of the form MAJOR.MINOR.PATCH using integer components. Return -1 if left < right, 0 if equal, and 1 if left > right. Ignore a leading v.",difficulty:"Medium",functionName:"semverCompare",params:[{name:"left",type:"string"},{name:"right",type:"string"}],returns:{type:"integer"},tags:["Go","Modules","Parsing"],examples:[{input:'left = "v1.2.3", right = "1.10.0"',output:"-1"},{input:'left = "2.0.0", right = "2.0.0"',output:"0"}],constraints:["Each component fits in an integer.","Inputs have exactly three numeric components."],hints:["Strip a leading v.","Parse the first three dot-separated numbers.","Compare major, then minor, then patch."],explanation:"Semantic versions compare numerically per component, not lexicographically; 1.10.0 is newer than 1.2.3.",starter:`func semverCompare(left string, right string) int {
    // Write your solution here.
    return 0
}`,solution:`func semverCompare(left string, right string) int {
    a := parseVersion(left)
    b := parseVersion(right)
    for i := 0; i < 3; i++ {
        if a[i] < b[i] { return -1 }
        if a[i] > b[i] { return 1 }
    }
    return 0
}

func parseVersion(text string) [3]int {
    if len(text) > 0 && (text[0] == 'v' || text[0] == 'V') {
        text = text[1:]
    }
    parts := [3]int{}
    index := 0
    number := 0
    for i := 0; i < len(text) && index < 3; i++ {
        if text[i] == '.' {
            parts[index] = number
            index++
            number = 0
        } else if text[i] >= '0' && text[i] <= '9' {
            number = number*10 + int(text[i]-'0')
        }
    }
    if index < 3 {
        parts[index] = number
    }
    return parts
}`,tests:[{args:["v1.2.3","1.10.0"],expected:-1},{args:["2.0.0","2.0.0"],expected:0},{args:["1.2.10","1.2.9"],expected:1},{args:["0.1.0","0.0.9"],expected:1}]}),a({language:"go",id:"god-s3-error-code",title:"Extract an error code",statement:"An error starts with E followed by digits, such as E404. Return the numeric code, or -1 if the format is invalid or the number does not fit in an integer.",difficulty:"Medium",functionName:"errorCode",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Go","Errors","Parsing"],examples:[{input:'text = "E404"',output:"404"},{input:'text = "404"',output:"-1"}],constraints:["0 <= text.length <= 100","Return -1 on overflow."],hints:["Require a leading E.","Require at least one digit after it.","Check overflow before multiplying."],explanation:"A code parser validates the prefix, the digit run, and the numeric range. Returning -1 makes failure explicit without an error type.",starter:`func errorCode(text string) int {
    // Write your solution here.
    return -1
}`,solution:`func errorCode(text string) int {
    if len(text) < 2 || text[0] != 'E' {
        return -1
    }
    value := 0
    for i := 1; i < len(text); i++ {
        if text[i] < '0' || text[i] > '9' {
            return -1
        }
        digit := int(text[i]-'0')
        if value > (1000000000-digit)/10 {
            return -1
        }
        value = value*10 + digit
    }
    return value
}`,tests:[{args:["E404"],expected:404},{args:["404"],expected:-1},{args:["E"],expected:-1},{args:["E12x"],expected:-1}]}),a({language:"go",id:"god-s3-validate-field",title:"Validate a required field",statement:'Return "ok" when the trimmed name is non-empty and at most 20 bytes. Return "missing" for an empty trimmed name, and "too long" otherwise.',difficulty:"Easy",functionName:"validateField",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Go","Validation","Strings"],examples:[{input:'name = "  ada "',output:'"ok"'},{input:'name = "   "',output:'"missing"'}],constraints:["0 <= name.length <= 1000"],hints:["Trim ASCII spaces and tabs.","Check empty before length.","Compare the trimmed length with 20."],explanation:"Validation trims presentation whitespace before applying the required and length rules, so the policy is consistent across callers.",starter:`func validateField(name string) string {
    // Write your solution here.
    return ""
}`,solution:`func validateField(name string) string {
    start, end := 0, len(name)
    for start < end && (name[start] == ' ' || name[start] == '\\t') { start++ }
    for end > start && (name[end-1] == ' ' || name[end-1] == '\\t') { end-- }
    trimmed := name[start:end]
    if len(trimmed) == 0 {
        return "missing"
    }
    if len(trimmed) > 20 {
        return "too long"
    }
    return "ok"
}`,tests:[{args:["  ada "],expected:"ok"},{args:["   "],expected:"missing"},{args:["abcdefghijklmnopqrstu"],expected:"too long"},{args:["go"],expected:"ok"}]}),a({language:"go",id:"god-s3-merge-intervals",title:"Merge overlapping intervals",statement:"Intervals are [start, end] with start <= end, given in ascending start order. Merge every overlapping or touching interval and return the merged list.",difficulty:"Hard",functionName:"mergeIntervals",params:[{name:"intervals",type:"integer[][]"}],returns:{type:"integer[][]"},tags:["Go","Slices","Intervals"],examples:[{input:"intervals = [[1, 3], [2, 6], [8, 10]]",output:"[[1, 6], [8, 10]]"},{input:"intervals = []",output:"[]"}],constraints:["0 <= intervals.length <= 100000","Each interval has exactly two values.","Input is sorted by start."],hints:["Start with the first interval.","If the next start <= current end, extend the end.","Otherwise append the current interval and start a new one."],explanation:"Because the input is sorted, one pass suffices. Touching intervals merge when the next start equals the current end.",starter:`func mergeIntervals(intervals [][]int) [][]int {
    // Write your solution here.
    return nil
}`,solution:`func mergeIntervals(intervals [][]int) [][]int {
    result := [][]int{}
    if len(intervals) == 0 {
        return result
    }
    current := []int{intervals[0][0], intervals[0][1]}
    for i := 1; i < len(intervals); i++ {
        next := intervals[i]
        if next[0] <= current[1] {
            if next[1] > current[1] {
                current[1] = next[1]
            }
        } else {
            result = append(result, current)
            current = []int{next[0], next[1]}
        }
    }
    result = append(result, current)
    return result
}`,tests:[{args:[[[1,3],[2,6],[8,10]]],expected:[[1,6],[8,10]]},{args:[[]],expected:[]},{args:[[[1,2],[2,3]]],expected:[[1,3]]},{args:[[[1,2],[5,6]]],expected:[[1,2],[5,6]]}]})];var Y=[a({language:"go",id:"god-worker-chunks",title:"Split work into contiguous chunks",statement:"Split the values into at most workers contiguous chunks of nearly equal size. Earlier chunks may contain one more element. Return an empty slice when workers is not positive or values is empty.",difficulty:"Medium",functionName:"workerChunks",params:[{name:"values",type:"integer[]"},{name:"workers",type:"integer"}],returns:{type:"integer[][]"},tags:["Go","Goroutines","Slices"],examples:[{input:"values = [1, 2, 3, 4, 5], workers = 2",output:"[[1, 2, 3], [4, 5]]"},{input:"values = [], workers = 3",output:"[]"}],constraints:["0 <= values.length <= 100000","-1,000,000 <= workers <= 1,000,000"],hints:["Cap workers at len(values).","Compute base size and remainder.","Give the first remainder chunks one extra element."],explanation:"Balanced chunks keep worker runtimes close. The remainder is distributed to the first chunks so the sizes differ by at most one. Each worker returns its chunk with an index so the concurrent results can be reassembled in input order.",starter:`func workerChunks(values []int, workers int) [][]int {
    // Write your solution here.
    return nil
}`,solution:`func workerChunks(values []int, workers int) [][]int {
    result := [][]int{}
    if workers <= 0 || len(values) == 0 {
        return result
    }
    if workers > len(values) {
        workers = len(values)
    }
    base := len(values) / workers
    extra := len(values) % workers
    type chunk struct {
        index  int
        values []int
    }
    done := make(chan chunk, workers)
    start := 0
    for i := 0; i < workers; i++ {
        size := base
        if i < extra {
            size++
        }
        go func(index, start, end int) {
            copyOfRange := append([]int(nil), values[start:end]...)
            done <- chunk{index: index, values: copyOfRange}
        }(i, start, start+size)
        start += size
    }
    result = make([][]int, workers)
    for i := 0; i < workers; i++ {
        part := <-done
        result[part.index] = part.values
    }
    return result
}`,tests:[{args:[[1,2,3,4,5],2],expected:[[1,2,3],[4,5]]},{args:[[],3],expected:[]},{args:[[1,2,3],5],expected:[[1],[2],[3]]},{args:[[1,2],0],expected:[]}]}),a({language:"go",id:"god-channel-sum",title:"Sum a channel of values",statement:"Given the values that would arrive on a channel, return their sum.",difficulty:"Easy",functionName:"channelSum",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Channels","Loops"],examples:[{input:"values = [1, 2, 3]",output:"6"},{input:"values = []",output:"0"}],constraints:["0 <= values.length <= 100000","The sum fits in an integer."],hints:["Accumulate in one pass.","Return 0 for an empty input.","Do not sort or allocate a new slice."],explanation:"The producer owns the send side and closes when the slice is exhausted. The consumer ranges until that close, so termination is part of the channel contract rather than a separate length check.",starter:`func channelSum(values []int) int {
    // Write your solution here.
    return 0
}`,solution:`func channelSum(values []int) int {
    valuesCh := make(chan int)
    go func() {
        defer close(valuesCh)
        for _, value := range values {
            valuesCh <- value
        }
    }()
    total := 0
    for value := range valuesCh {
        total += value
    }
    return total
}`,tests:[{args:[[1,2,3]],expected:6},{args:[[]],expected:0},{args:[[-2,5]],expected:3},{args:[[7]],expected:7}]}),a({language:"go",id:"god-select-first",title:"First ready value",statement:"Return the first positive value in the slice, or -1 when none is positive. This models a select that takes the first ready case.",difficulty:"Easy",functionName:"selectFirst",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Select","Loops"],examples:[{input:"values = [0, -2, 5, 7]",output:"5"},{input:"values = [0, -1]",output:"-1"}],constraints:["0 <= values.length <= 100000"],hints:["Scan from the beginning.","Return immediately on the first positive value.","Return -1 after the loop."],explanation:"Selecting the first ready case is not a search for the maximum; order matters, and the function returns as soon as the condition holds.",starter:`func selectFirst(values []int) int {
    // Write your solution here.
    return -1
}`,solution:`func selectFirst(values []int) int {
    for _, value := range values {
        if value > 0 {
            return value
        }
    }
    return -1
}`,tests:[{args:[[0,-2,5,7]],expected:5},{args:[[0,-1]],expected:-1},{args:[[]],expected:-1},{args:[[3,4]],expected:3}]}),a({language:"go",id:"god-transfer",title:"Apply transfers with a zero floor",statement:"Start with a balance of zero. Apply each signed transfer in order. The balance may not go below zero; a transfer that would do so is ignored. Return the final balance.",difficulty:"Medium",functionName:"transferBalance",params:[{name:"transfers",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Sync","State machines"],examples:[{input:"transfers = [10, -3, -20, 5]",output:"12"},{input:"transfers = [-1, 4]",output:"4"}],constraints:["0 <= transfers.length <= 100000","The balance fits in an integer."],hints:["Keep one balance variable.","Check balance + amount >= 0 before applying.","Ignored transfers have no effect."],explanation:"The zero floor is an invariant. A single owner goroutine serializes every guarded transition, and the caller receives the final balance only after the updates channel is closed.",starter:`func transferBalance(transfers []int) int {
    // Write your solution here.
    return 0
}`,solution:`func transferBalance(transfers []int) int {
    updates := make(chan int)
    result := make(chan int)
    go func() {
        balance := 0
        for amount := range updates {
            if balance+amount >= 0 {
                balance += amount
            }
        }
        result <- balance
    }()
    for _, amount := range transfers {
        updates <- amount
    }
    close(updates)
    return <-result
}`,tests:[{args:[[10,-3,-20,5]],expected:12},{args:[[-1,4]],expected:4},{args:[[]],expected:0},{args:[[5,-5]],expected:0}]}),a({language:"go",id:"god-deadline-class",title:"Classify a deadline",statement:'Return "expired" for a deadline of 0 or less, "soon" for 1 through 100 milliseconds, and "later" for anything above 100.',difficulty:"Easy",functionName:"deadlineClass",params:[{name:"milliseconds",type:"integer"}],returns:{type:"string"},tags:["Go","Context","Timeouts"],examples:[{input:"milliseconds = 0",output:'"expired"'},{input:"milliseconds = 50",output:'"soon"'}],constraints:["-1,000,000 <= milliseconds <= 1,000,000"],hints:["Check the expired boundary first.","Use 100 as the inclusive upper bound for soon.","Everything else is later."],explanation:"A closed channel is always ready, so it models an already-expired deadline without a timer. The non-blocking select distinguishes the already-done state before examining the remaining ranges.",starter:`func deadlineClass(milliseconds int) string {
    // Write your solution here.
    return ""
}`,solution:`func deadlineClass(milliseconds int) string {
    expired := make(chan struct{})
    if milliseconds <= 0 {
        close(expired)
    }
    select {
    case <-expired:
        return "expired"
    default:
    }
    if milliseconds <= 100 {
        return "soon"
    }
    return "later"
}`,tests:[{args:[0],expected:"expired"},{args:[50],expected:"soon"},{args:[101],expected:"later"},{args:[-5],expected:"expired"}]}),a({language:"go",id:"god-pipeline-sum",title:"Sum of squares through a pipeline",statement:"Return the sum of the squares of the values. This is a pipeline with a square stage followed by a sum stage.",difficulty:"Easy",functionName:"pipelineSum",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Pipelines","Loops"],examples:[{input:"values = [1, 2, 3]",output:"14"},{input:"values = []",output:"0"}],constraints:["0 <= values.length <= 100000","The sum fits in an integer."],hints:["Square each value as you visit it.","Accumulate into total.","Do not allocate an intermediate slice."],explanation:"Each stage owns one channel and closes it when its input ends. The consumer does not need to know how many values were produced, and a zero-length input still terminates because both goroutines close their outputs.",starter:`func pipelineSum(values []int) int {
    // Write your solution here.
    return 0
}`,solution:`func pipelineSum(values []int) int {
    source := make(chan int)
    squares := make(chan int)
    go func() {
        defer close(source)
        for _, value := range values {
            source <- value
        }
    }()
    go func() {
        defer close(squares)
        for value := range source {
            squares <- value * value
        }
    }()
    total := 0
    for square := range squares {
        total += square
    }
    return total
}`,tests:[{args:[[1,2,3]],expected:14},{args:[[]],expected:0},{args:[[-2,2]],expected:8},{args:[[5]],expected:25}]}),a({language:"go",id:"god-s4-fan-in",title:"Flatten fan-in results",statement:"Several workers return slices. Flatten them in worker order into one slice.",difficulty:"Easy",functionName:"fanIn",params:[{name:"groups",type:"integer[][]"}],returns:{type:"integer[]"},tags:["Go","Fan-in","Slices"],examples:[{input:"groups = [[1, 2], [3], []]",output:"[1, 2, 3]"},{input:"groups = []",output:"[]"}],constraints:["0 <= groups.length <= 1000","Each group has at most 10000 values."],hints:["Preallocate capacity by summing lengths.","Append each group in order.","Return a non-nil empty slice."],explanation:"Fan-in merges independent result streams. Preserving group order makes the merge deterministic even when workers finish at different times.",starter:`func fanIn(groups [][]int) []int {
    // Write your solution here.
    return nil
}`,solution:`func fanIn(groups [][]int) []int {
    total := 0
    for _, group := range groups {
        total += len(group)
    }
    result := make([]int, 0, total)
    for _, group := range groups {
        result = append(result, group...)
    }
    return result
}`,tests:[{args:[[[1,2],[3],[]]],expected:[1,2,3]},{args:[[]],expected:[]},{args:[[[],[]]],expected:[]},{args:[[[4],[5,6]]],expected:[4,5,6]}]}),a({language:"go",id:"god-s4-bounded-sum",title:"Sum with a budget",statement:"Return the sum of the first count values, stopping early at the end of the slice. A negative count sums nothing.",difficulty:"Easy",functionName:"boundedSum",params:[{name:"values",type:"integer[]"},{name:"count",type:"integer"}],returns:{type:"integer"},tags:["Go","Bounded work","Loops"],examples:[{input:"values = [1, 2, 3, 4], count = 2",output:"3"},{input:"values = [1, 2], count = 5",output:"3"}],constraints:["0 <= values.length <= 100000","-1,000,000 <= count <= 1,000,000"],hints:["Clamp count to len(values).","Return 0 for a non-positive count.","Sum only the prefix."],explanation:"A bounded worker processes at most count items, and the slice end is the hard limit. Clamping expresses both bounds.",starter:`func boundedSum(values []int, count int) int {
    // Write your solution here.
    return 0
}`,solution:`func boundedSum(values []int, count int) int {
    if count <= 0 || len(values) == 0 {
        return 0
    }
    if count > len(values) {
        count = len(values)
    }
    total := 0
    for i := 0; i < count; i++ {
        total += values[i]
    }
    return total
}`,tests:[{args:[[1,2,3,4],2],expected:3},{args:[[1,2],5],expected:3},{args:[[1,2],-1],expected:0},{args:[[],3],expected:0}]}),a({language:"go",id:"god-s4-round-robin",title:"Round-robin worker loads",statement:"Distribute each value to workers in round-robin order and return the total load for each worker. Return an empty slice when workers is not positive or values is empty.",difficulty:"Medium",functionName:"roundRobin",params:[{name:"values",type:"integer[]"},{name:"workers",type:"integer"}],returns:{type:"integer[]"},tags:["Go","Worker pools","Slices"],examples:[{input:"values = [1, 2, 3, 4, 5], workers = 2",output:"[9, 6]"},{input:"values = [], workers = 2",output:"[]"}],constraints:["0 <= values.length <= 100000","-1,000,000 <= workers <= 1,000,000","Loads fit in an integer."],hints:["Allocate one total per worker.","Use index % workers to choose the worker.","Guard workers <= 0 before modulo."],explanation:"Round-robin assigns item i to i modulo workers. The total per worker is the sum of its assigned values.",starter:`func roundRobin(values []int, workers int) []int {
    // Write your solution here.
    return nil
}`,solution:`func roundRobin(values []int, workers int) []int {
    if workers <= 0 || len(values) == 0 {
        return []int{}
    }
    loads := make([]int, workers)
    for i, value := range values {
        loads[i%workers] += value
    }
    return loads
}`,tests:[{args:[[1,2,3,4,5],2],expected:[9,6]},{args:[[],2],expected:[]},{args:[[1,2,3],3],expected:[1,2,3]},{args:[[1,2],0],expected:[]}]}),a({language:"go",id:"god-s4-merge-results",title:"Merge sorted worker results",statement:"Each group is sorted ascending. Merge all groups into one sorted slice. Return an empty slice when there are no groups.",difficulty:"Hard",functionName:"mergeResults",params:[{name:"groups",type:"integer[][]"}],returns:{type:"integer[]"},tags:["Go","Merge","Fan-in"],examples:[{input:"groups = [[1, 4], [2, 3], [5]]",output:"[1, 2, 3, 4, 5]"},{input:"groups = []",output:"[]"}],constraints:["0 <= groups.length <= 1000","Each group is sorted ascending.","Total values fit in memory."],hints:["Use one index per group.","Repeatedly choose the smallest current value.","Stop when every group is exhausted."],explanation:"A k-way merge keeps one cursor per sorted group and selects the minimum each round. The total work is O(total values * groups) in this simple version.",starter:`func mergeResults(groups [][]int) []int {
    // Write your solution here.
    return nil
}`,solution:`func mergeResults(groups [][]int) []int {
    total := 0
    for _, group := range groups {
        total += len(group)
    }
    result := make([]int, 0, total)
    indexes := make([]int, len(groups))
    for len(result) < total {
        bestGroup := -1
        for i, group := range groups {
            if indexes[i] >= len(group) {
                continue
            }
            if bestGroup == -1 || group[indexes[i]] < groups[bestGroup][indexes[bestGroup]] {
                bestGroup = i
            }
        }
        result = append(result, groups[bestGroup][indexes[bestGroup]])
        indexes[bestGroup]++
    }
    return result
}`,tests:[{args:[[[1,4],[2,3],[5]]],expected:[1,2,3,4,5]},{args:[[]],expected:[]},{args:[[[],[1]]],expected:[1]},{args:[[[1,2],[1,3]]],expected:[1,1,2,3]}]}),a({language:"go",id:"god-s4-cancel-count",title:"Count cancellations",statement:'Count the lines that equal "cancel" after trimming leading and trailing ASCII spaces and tabs.',difficulty:"Easy",functionName:"cancelCount",params:[{name:"lines",type:"string[]"}],returns:{type:"integer"},tags:["Go","Cancellation","Strings"],examples:[{input:'lines = ["cancel", " cancel ", "done"]',output:"2"},{input:"lines = []",output:"0"}],constraints:["0 <= lines.length <= 100000"],hints:["Trim both ends of each line.","Compare the result with cancel.","Increment once per match."],explanation:"Trimming normalizes presentation whitespace before the exact comparison. Cancellation is a control signal, not a substring search.",starter:`func cancelCount(lines []string) int {
    // Write your solution here.
    return 0
}`,solution:`func cancelCount(lines []string) int {
    count := 0
    for _, line := range lines {
        start, end := 0, len(line)
        for start < end && (line[start] == ' ' || line[start] == '\\t') { start++ }
        for end > start && (line[end-1] == ' ' || line[end-1] == '\\t') { end-- }
        if line[start:end] == "cancel" {
            count++
        }
    }
    return count
}`,tests:[{args:[["cancel"," cancel ","done"]],expected:2},{args:[[]],expected:0},{args:[["cancelled"]],expected:0},{args:[["	cancel	"]],expected:1}]}),a({language:"go",id:"god-s4-retry-budget",title:"Retry within a budget",statement:"Each attempt costs cost units. Return the number of complete attempts that fit in budget, capped at maxAttempts. Return 0 when cost is not positive or budget is negative.",difficulty:"Easy",functionName:"retryBudget",params:[{name:"budget",type:"integer"},{name:"cost",type:"integer"},{name:"maxAttempts",type:"integer"}],returns:{type:"integer"},tags:["Go","Retries","Budgets"],examples:[{input:"budget = 10, cost = 3, maxAttempts = 5",output:"3"},{input:"budget = 2, cost = 3, maxAttempts = 5",output:"0"}],constraints:["-1,000,000 <= budget, cost, maxAttempts <= 1,000,000"],hints:["Check the invalid cases first.","Divide budget by cost for the affordable count.","Cap the result at maxAttempts."],explanation:"A retry budget is a floor division plus a policy cap. The function never returns a negative attempt count.",starter:`func retryBudget(budget int, cost int, maxAttempts int) int {
    // Write your solution here.
    return 0
}`,solution:`func retryBudget(budget int, cost int, maxAttempts int) int {
    if budget < 0 || cost <= 0 || maxAttempts <= 0 {
        return 0
    }
    attempts := budget / cost
    if attempts > maxAttempts {
        attempts = maxAttempts
    }
    return attempts
}`,tests:[{args:[10,3,5],expected:3},{args:[2,3,5],expected:0},{args:[100,10,4],expected:4},{args:[-1,3,5],expected:0},{args:[10,0,5],expected:0},{args:[10,-2,5],expected:0},{args:[0,3,5],expected:0},{args:[10,3,0],expected:0}]})];var Z=[a({language:"go",id:"god-line-count",title:"Count lines in a stream",statement:"Count the lines in the text. A final line without a trailing newline counts. Empty text has zero lines.",difficulty:"Easy",functionName:"lineCount",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Go","I/O","Strings"],examples:[{input:'text = "a\\nb\\n"',output:"2"},{input:'text = "a\\nb"',output:"2"}],constraints:["0 <= text.length <= 1000000"],hints:["Empty text is zero lines.","Count newline bytes and add one for a non-empty final line.","Do not count a trailing newline as an extra empty line."],explanation:"A stream line count depends on whether the final line is terminated. The rule counts records, not newline characters.",starter:`func lineCount(text string) int {
    // Write your solution here.
    return 0
}`,solution:`func lineCount(text string) int {
    if len(text) == 0 {
        return 0
    }
    count := 0
    for i := 0; i < len(text); i++ {
        if text[i] == '\\n' {
            count++
        }
    }
    if text[len(text)-1] != '\\n' {
        count++
    }
    return count
}`,tests:[{args:[`a
b
`],expected:2},{args:[`a
b`],expected:2},{args:[""],expected:0},{args:[`
`],expected:1}]}),a({language:"go",id:"god-status-class",title:"Classify an HTTP status",statement:'Return "success" for 200\u2013299, "redirect" for 300\u2013399, "client" for 400\u2013499, "server" for 500\u2013599, and "unknown" otherwise.',difficulty:"Easy",functionName:"statusClass",params:[{name:"status",type:"integer"}],returns:{type:"string"},tags:["Go","HTTP","Status codes"],examples:[{input:"status = 204",output:'"success"'},{input:"status = 404",output:'"client"'}],constraints:["0 <= status <= 999"],hints:["Use status / 100 or range checks.","Handle 2 through 5 explicitly.","Everything else is unknown."],explanation:"HTTP status classes are defined by the hundreds digit. Range checks make the boundaries explicit.",starter:`func statusClass(status int) string {
    // Write your solution here.
    return "unknown"
}`,solution:`func statusClass(status int) string {
    switch {
    case status >= 200 && status <= 299: return "success"
    case status >= 300 && status <= 399: return "redirect"
    case status >= 400 && status <= 499: return "client"
    case status >= 500 && status <= 599: return "server"
    default: return "unknown"
    }
}`,tests:[{args:[204],expected:"success"},{args:[404],expected:"client"},{args:[301],expected:"redirect"},{args:[503],expected:"server"},{args:[99],expected:"unknown"}]}),a({language:"go",id:"god-sql-placeholders",title:"Build a placeholder list",statement:'Return a comma-separated list of n question-mark placeholders, for example "?, ?, ?" for 3. Return an empty string for n <= 0.',difficulty:"Easy",functionName:"placeholders",params:[{name:"n",type:"integer"}],returns:{type:"string"},tags:["Go","SQL","Strings"],examples:[{input:"n = 3",output:'"?, ?, ?"'},{input:"n = 0",output:'""'}],constraints:["-1,000,000 <= n <= 1,000,000"],hints:["Return early for n <= 0.",'Append "?" for the first item.','Precede later items with ", ".'],explanation:"Placeholders are generated by count, while values are passed separately. Never interpolate values into the SQL text.",starter:`func placeholders(n int) string {
    // Write your solution here.
    return ""
}`,solution:`func placeholders(n int) string {
    if n <= 0 {
        return ""
    }
    result := ""
    for i := 0; i < n; i++ {
        if i > 0 {
            result += ", "
        }
        result += "?"
    }
    return result
}`,tests:[{args:[3],expected:"?, ?, ?"},{args:[0],expected:""},{args:[1],expected:"?"},{args:[-1],expected:""}]}),a({language:"go",id:"god-flag-value",title:"Read a flag value",statement:"Find the first argument of the form -name=value or --name=value and return value. Return an empty string when the flag is absent or has no value.",difficulty:"Easy",functionName:"flagValue",params:[{name:"args",type:"string[]"}],returns:{type:"string"},tags:["Go","CLI","Parsing"],examples:[{input:'args = ["-count=3", "-name=ada"]',output:'"ada"'},{input:'args = ["-name="]',output:'""'}],constraints:["0 <= args.length <= 10000"],hints:["Check both one-dash and two-dash prefixes.","Split at the first equals sign.","Match the name exactly."],explanation:"A flag parser separates the name from the value at the first equals sign. Empty values are rejected by this function\u2019s contract.",starter:`func flagValue(args []string) string {
    // Write your solution here.
    return ""
}`,solution:`func flagValue(args []string) string {
    for _, arg := range args {
        prefix := ""
        if len(arg) >= 2 && arg[0] == '-' && arg[1] == '-' {
            prefix = "--"
        } else if len(arg) >= 1 && arg[0] == '-' {
            prefix = "-"
        } else {
            continue
        }
        rest := arg[len(prefix):]
        for i := 0; i < len(rest); i++ {
            if rest[i] == '=' {
                if rest[:i] == "name" && rest[i+1:] != "" {
                    return rest[i+1:]
                }
                break
            }
        }
    }
    return ""
}`,tests:[{args:[["-count=3","-name=ada"]],expected:"ada"},{args:[["-name="]],expected:""},{args:[["--name=go"]],expected:"go"},{args:[["name=ada"]],expected:""}]}),a({language:"go",id:"god-log-level",title:"Rank a log level",statement:'Return 0 for "debug", 1 for "info", 2 for "warn", 3 for "error", and -1 for anything else. Match case-insensitively.',difficulty:"Easy",functionName:"logLevel",params:[{name:"level",type:"string"}],returns:{type:"integer"},tags:["Go","Observability","Strings"],examples:[{input:'level = "INFO"',output:"1"},{input:'level = "trace"',output:"-1"}],constraints:["0 <= level.length <= 100"],hints:["Lowercase ASCII letters before comparing.","Use a switch on the normalized text.","Return -1 for unknown levels."],explanation:"A level rank supports threshold checks: a logger emits records at or above its configured rank. Normalizing case makes the input forgiving.",starter:`func logLevel(level string) int {
    // Write your solution here.
    return -1
}`,solution:`func logLevel(level string) int {
    normalized := make([]byte, len(level))
    for i := 0; i < len(level); i++ {
        c := level[i]
        if c >= 'A' && c <= 'Z' {
            c += 32
        }
        normalized[i] = c
    }
    switch string(normalized) {
    case "debug": return 0
    case "info": return 1
    case "warn": return 2
    case "error": return 3
    default: return -1
    }
}`,tests:[{args:["INFO"],expected:1},{args:["trace"],expected:-1},{args:["Warn"],expected:2},{args:["error"],expected:3},{args:["debug"],expected:0}]}),a({language:"go",id:"god-platform-tag",title:"Check a build target",statement:'Return "os/arch" when os is linux, darwin, or windows and arch is amd64 or arm64. Return "unsupported" otherwise.',difficulty:"Easy",functionName:"platformTag",params:[{name:"os",type:"string"},{name:"arch",type:"string"}],returns:{type:"string"},tags:["Go","Build tags","Validation"],examples:[{input:'os = "linux", arch = "amd64"',output:'"linux/amd64"'},{input:'os = "plan9", arch = "amd64"',output:'"unsupported"'}],constraints:["0 <= os.length, arch.length <= 100"],hints:["Check both values against the allowlists.","Build the result with a slash.","Do not accept prefixes or uppercase variants."],explanation:"A build target is a pair from a known matrix. Validating both components prevents a partially supported target from looking valid.",starter:`func platformTag(os string, arch string) string {
    // Write your solution here.
    return "unsupported"
}`,solution:`func platformTag(os string, arch string) string {
    validOS := os == "linux" || os == "darwin" || os == "windows"
    validArch := arch == "amd64" || arch == "arm64"
    if !validOS || !validArch {
        return "unsupported"
    }
    return os + "/" + arch
}`,tests:[{args:["linux","amd64"],expected:"linux/amd64"},{args:["plan9","amd64"],expected:"unsupported"},{args:["windows","arm64"],expected:"windows/arm64"},{args:["linux","386"],expected:"unsupported"}]}),a({language:"go",id:"god-s5-csv-fields",title:"Count CSV fields",statement:"Count comma-separated fields, ignoring commas inside double-quoted sections. Return 0 for empty text.",difficulty:"Medium",functionName:"csvFields",params:[{name:"line",type:"string"}],returns:{type:"integer"},tags:["Go","CSV","Parsing"],examples:[{input:'line = "a,b,c"',output:"3"},{input:'line = "a,\\"b,c\\",d"',output:"3"}],constraints:["0 <= line.length <= 100000","Quotes are balanced."],hints:["Track whether you are inside quotes.","Count fields as commas outside quotes + 1.","Empty text has zero fields."],explanation:"A CSV field separator is a comma outside a quoted region. A single boolean state is enough for this simplified grammar.",starter:`func csvFields(line string) int {
    // Write your solution here.
    return 0
}`,solution:`func csvFields(line string) int {
    if len(line) == 0 {
        return 0
    }
    fields := 1
    quoted := false
    for i := 0; i < len(line); i++ {
        if line[i] == '"' {
            quoted = !quoted
        } else if line[i] == ',' && !quoted {
            fields++
        }
    }
    return fields
}`,tests:[{args:["a,b,c"],expected:3},{args:['a,"b,c",d'],expected:3},{args:[""],expected:0},{args:["a"],expected:1},{args:['a,"b""c",d'],expected:3},{args:["a,,b"],expected:3},{args:['"a,b'],expected:1}]}),a({language:"go",id:"god-s5-parse-duration",title:"Format seconds as a duration",statement:'Format non-negative seconds as hours, minutes, and seconds using at most two units: "1h2m" for 3720, "2m3s" for 123, and "45s" for 45. Omit zero leading units.',difficulty:"Medium",functionName:"formatDuration",params:[{name:"seconds",type:"integer"}],returns:{type:"string"},tags:["Go","Time","Formatting"],examples:[{input:"seconds = 3720",output:'"1h2m"'},{input:"seconds = 123",output:'"2m3s"'}],constraints:["0 <= seconds <= 1,000,000"],hints:["Compute hours, minutes, seconds.","Emit at most two non-zero units.","Zero seconds should print 0s."],explanation:"A duration formatter chooses the two most significant non-zero units. The rule is a presentation contract, not a mathematical one.",starter:`func formatDuration(seconds int) string {
    // Write your solution here.
    return ""
}`,solution:`func formatDuration(seconds int) string {
    if seconds == 0 {
        return "0s"
    }
    h := seconds / 3600
    m := (seconds % 3600) / 60
    s := seconds % 60
    parts := []string{}
    if h > 0 { parts = append(parts, itoa(h)+"h") }
    if m > 0 { parts = append(parts, itoa(m)+"m") }
    if s > 0 { parts = append(parts, itoa(s)+"s") }
    if len(parts) > 2 {
        parts = parts[:2]
    }
    result := ""
    for _, part := range parts { result += part }
    return result
}

func itoa(n int) string {
    if n == 0 { return "0" }
    digits := ""
    for n > 0 {
        digits = string(byte('0'+n%10)) + digits
        n /= 10
    }
    return digits
}`,tests:[{args:[3720],expected:"1h2m"},{args:[123],expected:"2m3s"},{args:[45],expected:"45s"},{args:[0],expected:"0s"}]}),a({language:"go",id:"god-s5-header",title:"Canonicalize an HTTP header name",statement:"Return the canonical header form: the first letter and every letter after a hyphen uppercase, all other letters lowercase. Preserve hyphens.",difficulty:"Medium",functionName:"canonicalHeader",params:[{name:"name",type:"string"}],returns:{type:"string"},tags:["Go","HTTP","Headers"],examples:[{input:'name = "content-type"',output:'"Content-Type"'},{input:'name = "X-REQUEST-ID"',output:'"X-Request-Id"'}],constraints:["0 <= name.length <= 1000"],hints:["Track whether the next letter starts a segment.","Uppercase ASCII letters at a segment start.","Lowercase the rest."],explanation:"Canonicalization is a deterministic mapping, which is why HTTP header names are case-insensitive but stored in one form.",starter:`func canonicalHeader(name string) string {
    // Write your solution here.
    return ""
}`,solution:`func canonicalHeader(name string) string {
    result := make([]byte, len(name))
    upper := true
    for i := 0; i < len(name); i++ {
        c := name[i]
        if c == '-' {
            result[i] = c
            upper = true
            continue
        }
        if c >= 'A' && c <= 'Z' {
            c += 32
        }
        if upper && c >= 'a' && c <= 'z' {
            c -= 32
        }
        result[i] = c
        upper = false
    }
    return string(result)
}`,tests:[{args:["content-type"],expected:"Content-Type"},{args:["X-REQUEST-ID"],expected:"X-Request-Id"},{args:[""],expected:""},{args:["accept"],expected:"Accept"}]}),a({language:"go",id:"god-s5-env-lookup",title:"Look up an environment entry",statement:'Entries are "KEY=VALUE". Return the value for the first exact KEY match. Return an empty string when the key is absent or the entry has no value.',difficulty:"Easy",functionName:"envLookup",params:[{name:"entries",type:"string[]"},{name:"key",type:"string"}],returns:{type:"string"},tags:["Go","Configuration","Strings"],examples:[{input:'entries = ["A=1", "B=2", "A=3"], key = "A"',output:'"1"'},{input:'entries = ["A="], key = "A"',output:'""'}],constraints:["0 <= entries.length <= 10000","Keys are case-sensitive."],hints:["Split each entry at the first equals sign.","Compare the key exactly.","Return the first match, even if later duplicates exist."],explanation:"Environment lookup uses the first matching key and treats an empty value as empty, not absent. The distinction belongs to the caller.",starter:`func envLookup(entries []string, key string) string {
    // Write your solution here.
    return ""
}`,solution:`func envLookup(entries []string, key string) string {
    for _, entry := range entries {
        for i := 0; i < len(entry); i++ {
            if entry[i] == '=' {
                if entry[:i] == key {
                    return entry[i+1:]
                }
                break
            }
        }
    }
    return ""
}`,tests:[{args:[["A=1","B=2","A=3"],"A"],expected:"1"},{args:[["A="],"A"],expected:""},{args:[["A=1"],"B"],expected:""},{args:[["=x"],""],expected:"x"}]}),a({language:"go",id:"god-s5-bytes-human",title:"Format a byte count",statement:'Format a non-negative byte count using integer units: "512B", "2KB", "3MB", "4GB". Use 1024 bytes per unit and truncate toward zero. Use the largest unit that keeps the value at least 1 and below 1024.',difficulty:"Medium",functionName:"humanBytes",params:[{name:"bytes",type:"integer"}],returns:{type:"string"},tags:["Go","Formatting","I/O"],examples:[{input:"bytes = 512",output:'"512B"'},{input:"bytes = 2048",output:'"2KB"'}],constraints:["0 <= bytes <= 1,000,000,000,000"],hints:["Divide by 1024 while the value is at least 1024.","Track the unit index.","Append the unit suffix."],explanation:"Human formatting chooses a unit from magnitude, then truncates. The unit boundary is a presentation rule and must be tested.",starter:`func humanBytes(bytes int) string {
    // Write your solution here.
    return ""
}`,solution:`func humanBytes(bytes int) string {
    units := []string{"B", "KB", "MB", "GB", "TB"}
    value := bytes
    unit := 0
    for value >= 1024 && unit < len(units)-1 {
        value /= 1024
        unit++
    }
    return itoaBytes(value) + units[unit]
}

func itoaBytes(n int) string {
    if n == 0 { return "0" }
    digits := ""
    for n > 0 {
        digits = string(byte('0'+n%10)) + digits
        n /= 10
    }
    return digits
}`,tests:[{args:[512],expected:"512B"},{args:[2048],expected:"2KB"},{args:[0],expected:"0B"},{args:[1024*1024*3],expected:"3MB"},{args:[1023],expected:"1023B"},{args:[1024],expected:"1KB"},{args:[1536],expected:"1KB"},{args:[1024*1024-1],expected:"1023KB"}]}),a({language:"go",id:"god-s5-retry-after",title:"Clamp a Retry-After value",statement:"Clamp a server-provided retry delay into the inclusive range 1 through 3600 seconds. Return 1 for values below 1 and 3600 for values above 3600.",difficulty:"Easy",functionName:"retryAfter",params:[{name:"seconds",type:"integer"}],returns:{type:"integer"},tags:["Go","HTTP","Retries"],examples:[{input:"seconds = 0",output:"1"},{input:"seconds = 7200",output:"3600"}],constraints:["-1,000,000 <= seconds <= 1,000,000"],hints:["Check the lower bound first.","Check the upper bound second.","Return the original value in range."],explanation:"Clamping a server hint protects clients from both busy-loop retries and unreasonably long waits. The policy is explicit.",starter:`func retryAfter(seconds int) int {
    // Write your solution here.
    return 0
}`,solution:`func retryAfter(seconds int) int {
    if seconds < 1 {
        return 1
    }
    if seconds > 3600 {
        return 3600
    }
    return seconds
}`,tests:[{args:[0],expected:1},{args:[7200],expected:3600},{args:[30],expected:30},{args:[-5],expected:1}]})];var ee=[a({language:"go",id:"god-tag-name",title:"Read a JSON tag name",statement:'A struct tag is written as `json:"name"`. Return the value between the json quotes. Return an empty string when the tag is missing or malformed.',difficulty:"Easy",functionName:"tagName",params:[{name:"tag",type:"string"}],returns:{type:"string"},tags:["Go","Reflection","Struct tags"],examples:[{input:'tag = "json:\\"name\\""',output:'"name"'},{input:'tag = "xml:\\"name\\""',output:'""'}],constraints:["0 <= tag.length <= 1000","Tags use double quotes."],hints:["Find the json: prefix.","Require a double quote after the colon.","Read until the closing quote."],explanation:'Struct tags are strings with a small key:"value" grammar. A tag reader validates the key and the quoted value instead of splitting on every colon.',starter:`func tagName(tag string) string {
    // Write your solution here.
    return ""
}`,solution:`func tagName(tag string) string {
    const prefix = "json:\\""
    if len(tag) < len(prefix) || tag[:len(prefix)] != prefix {
        return ""
    }
    start := len(prefix)
    for i := start; i < len(tag); i++ {
        if tag[i] == '"' {
            return tag[start:i]
        }
    }
    return ""
}`,tests:[{args:['json:"name"'],expected:"name"},{args:['xml:"name"'],expected:""},{args:['json:""'],expected:""},{args:['json:"id,omitempty"'],expected:"id,omitempty"}]}),a({language:"go",id:"god-byte-sum",title:"Sum bytes",statement:"Return the sum of the byte values in the text. This models a checksum over a byte stream.",difficulty:"Easy",functionName:"byteSum",params:[{name:"text",type:"string"}],returns:{type:"integer"},tags:["Go","Unsafe","Bytes"],examples:[{input:'text = "AB"',output:"131"},{input:'text = "\xE9"',output:"364"}],constraints:["0 <= text.length <= 100000"],hints:["Range over bytes, not runes.","Accumulate the byte values.","An empty string sums to 0."],explanation:"A byte sum is a simple checksum. Iterating bytes avoids decoding UTF-8 and is the right level for a binary protocol.",starter:`func byteSum(text string) int {
    // Write your solution here.
    return 0
}`,solution:`func byteSum(text string) int {
    total := 0
    for i := 0; i < len(text); i++ {
        total += int(text[i])
    }
    return total
}`,tests:[{args:["AB"],expected:131},{args:["\xE9"],expected:364},{args:[""],expected:0},{args:["a"],expected:97}]}),a({language:"go",id:"god-iterator-sum",title:"Sum even-indexed values",statement:"Return the sum of the values at even indexes (0, 2, 4, ...).",difficulty:"Easy",functionName:"iteratorSum",params:[{name:"values",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Generics","Iterators"],examples:[{input:"values = [1, 2, 3, 4]",output:"4"},{input:"values = []",output:"0"}],constraints:["0 <= values.length <= 100000"],hints:["Step by two.","Add values[i].","Stop before len(values)."],explanation:"Index-based iteration is appropriate when the position is part of the traversal rule. A generic iterator could yield values, but this function needs indexes.",starter:`func iteratorSum(values []int) int {
    // Write your solution here.
    return 0
}`,solution:`func iteratorSum(values []int) int {
    total := 0
    for i := 0; i < len(values); i += 2 {
        total += values[i]
    }
    return total
}`,tests:[{args:[[1,2,3,4]],expected:4},{args:[[]],expected:0},{args:[[5]],expected:5},{args:[[1,2,3]],expected:4}]}),a({language:"go",id:"god-dedupe-sorted",title:"Dedupe a sorted slice in place",statement:"Return a new slice with duplicate adjacent values removed. The input is sorted ascending.",difficulty:"Easy",functionName:"dedupeSorted",params:[{name:"values",type:"integer[]"}],returns:{type:"integer[]"},tags:["Go","Slices","Performance"],examples:[{input:"values = [1, 1, 2, 3, 3]",output:"[1, 2, 3]"},{input:"values = []",output:"[]"}],constraints:["0 <= values.length <= 100000","Input is sorted ascending."],hints:["Compare each value with the last kept value.","Allocate at most len(values).","Append the first value separately or use a sentinel flag."],explanation:"Sorted input means duplicates are adjacent. A single pass and a write cursor remove them in O(n) time.",starter:`func dedupeSorted(values []int) []int {
    // Write your solution here.
    return nil
}`,solution:`func dedupeSorted(values []int) []int {
    result := make([]int, 0, len(values))
    for i, value := range values {
        if i == 0 || value != result[len(result)-1] {
            result = append(result, value)
        }
    }
    return result
}`,tests:[{args:[[1,1,2,3,3]],expected:[1,2,3]},{args:[[]],expected:[]},{args:[[4]],expected:[4]},{args:[[1,2,2,2]],expected:[1,2]}]}),a({language:"go",id:"god-constant-equal",title:"Compare secrets",statement:"Return true when the two strings are equal. This models a constant-time secret comparison; do not use early-exit string equality in a real secret check.",difficulty:"Easy",functionName:"constantEqual",params:[{name:"provided",type:"string"},{name:"expected",type:"string"}],returns:{type:"boolean"},tags:["Go","Security","Comparison"],examples:[{input:'provided = "token", expected = "token"',output:"true"},{input:'provided = "token", expected = "other"',output:"false"}],constraints:["0 <= provided.length, expected.length <= 10000"],hints:["Compare lengths first.","Accumulate differences without returning early.","Return true only when the accumulated difference is zero."],explanation:"The result is the same as equality, but the comparison examines every byte. Timing is not visible to this judge; the shape is the lesson.",starter:`func constantEqual(provided string, expected string) bool {
    // Write your solution here.
    return false
}`,solution:`func constantEqual(provided string, expected string) bool {
    if len(provided) != len(expected) {
        return false
    }
    difference := 0
    for i := 0; i < len(provided); i++ {
        difference |= int(provided[i] ^ expected[i])
    }
    return difference == 0
}`,tests:[{args:["token","token"],expected:!0},{args:["token","other"],expected:!1},{args:["",""],expected:!0},{args:["a","ab"],expected:!1}]}),a({language:"go",id:"god-route-status",title:"Map a route to a status",statement:'Return 200 for "GET /users", 201 for "POST /users", 204 for "DELETE /users/1", and 404 for anything else.',difficulty:"Easy",functionName:"routeStatus",params:[{name:"route",type:"string"}],returns:{type:"integer"},tags:["Go","Capstone","HTTP"],examples:[{input:'route = "GET /users"',output:"200"},{input:'route = "POST /users"',output:"201"}],constraints:["0 <= route.length <= 1000"],hints:["Use a switch on the exact route.","Return 404 in the default case.","Do not parse the path in this small function."],explanation:"A route table maps a request shape to a response status. The default is explicit, so a missing route cannot silently succeed.",starter:`func routeStatus(route string) int {
    // Write your solution here.
    return 404
}`,solution:`func routeStatus(route string) int {
    switch route {
    case "GET /users": return 200
    case "POST /users": return 201
    case "DELETE /users/1": return 204
    default: return 404
    }
}`,tests:[{args:["GET /users"],expected:200},{args:["POST /users"],expected:201},{args:["DELETE /users/1"],expected:204},{args:["PATCH /users/1"],expected:404}]}),a({language:"go",id:"god-s6-safe-path",title:"Join a path under a root",statement:'Join root and name with a slash, then return "denied" if the result escapes root through .. or an absolute name. Return the joined path otherwise.',difficulty:"Medium",functionName:"safePath",params:[{name:"root",type:"string"},{name:"name",type:"string"}],returns:{type:"string"},tags:["Go","Security","Paths"],examples:[{input:'root = "/srv/data", name = "reports/day.txt"',output:'"/srv/data/reports/day.txt"'},{input:'root = "/srv/data", name = "../secret"',output:'"denied"'}],constraints:["0 <= root.length, name.length <= 1000","Paths use forward slashes."],hints:["Reject an absolute name.","Track depth while scanning segments.","A depth below zero means escape."],explanation:"Lexical path validation must account for every .. segment, not just the first. An absolute name ignores the root entirely.",starter:`func safePath(root string, name string) string {
    // Write your solution here.
    return ""
}`,solution:`func safePath(root string, name string) string {
    if len(name) > 0 && name[0] == '/' {
        return "denied"
    }
    depth := 0
    start := 0
    for i := 0; i <= len(name); i++ {
        if i == len(name) || name[i] == '/' {
            segment := name[start:i]
            if segment == ".." {
                depth--
                if depth < 0 {
                    return "denied"
                }
            } else if segment != "" && segment != "." {
                depth++
            }
            start = i + 1
        }
    }
    return root + "/" + name
}`,tests:[{args:["/srv/data","reports/day.txt"],expected:"/srv/data/reports/day.txt"},{args:["/srv/data","../secret"],expected:"denied"},{args:["/srv/data","/etc/passwd"],expected:"denied"},{args:["/srv/data","a/../b"],expected:"/srv/data/a/../b"}]}),a({language:"go",id:"god-s6-retry-plan",title:"Build a retry schedule",statement:"Return the wait times for retries starting at 1 second and doubling, up to count entries, but never exceeding maxSeconds. Stop early when the next wait would exceed the cap.",difficulty:"Medium",functionName:"retryPlan",params:[{name:"count",type:"integer"},{name:"maxSeconds",type:"integer"}],returns:{type:"integer[]"},tags:["Go","Retries","Backoff"],examples:[{input:"count = 4, maxSeconds = 5",output:"[1, 2, 4]"},{input:"count = 0, maxSeconds = 10",output:"[]"}],constraints:["-1,000,000 <= count, maxSeconds <= 1,000,000"],hints:["Return empty for non-positive inputs.","Double the wait each round.","Stop before adding a wait above the cap."],explanation:"A capped exponential backoff is a sequence with a stopping condition. The cap is a hard limit, not a clamp that repeats.",starter:`func retryPlan(count int, maxSeconds int) []int {
    // Write your solution here.
    return nil
}`,solution:`func retryPlan(count int, maxSeconds int) []int {
    result := []int{}
    if count <= 0 || maxSeconds <= 0 {
        return result
    }
    wait := 1
    for i := 0; i < count; i++ {
        if wait > maxSeconds {
            break
        }
        result = append(result, wait)
        wait *= 2
    }
    return result
}`,tests:[{args:[4,5],expected:[1,2,4]},{args:[0,10],expected:[]},{args:[3,10],expected:[1,2,4]},{args:[5,1],expected:[1]}]}),a({language:"go",id:"god-s6-json-escape",title:"Escape a JSON string body",statement:'Escape backslash, double quote, newline, carriage return, and tab as \\\\, \\", \\n, \\r, and \\t. Leave other bytes unchanged. Do not add surrounding quotes.',difficulty:"Medium",functionName:"jsonEscape",params:[{name:"text",type:"string"}],returns:{type:"string"},tags:["Go","JSON","Security"],examples:[{input:'text = "a\\"b"',output:'"a\\\\\\"b"'},{input:'text = "a\\nb"',output:'"a\\\\nb"'}],constraints:["0 <= text.length <= 100000"],hints:["Map each special byte to two bytes.","Escape backslash before quote.","Copy ordinary bytes unchanged."],explanation:"JSON string escaping is contextual encoding. It prevents data from breaking the surrounding JSON syntax and is not a substitute for HTML escaping.",starter:`func jsonEscape(text string) string {
    // Write your solution here.
    return ""
}`,solution:`func jsonEscape(text string) string {
    result := make([]byte, 0, len(text))
    for i := 0; i < len(text); i++ {
        switch text[i] {
        case '\\\\': result = append(result, '\\\\', '\\\\')
        case '"': result = append(result, '\\\\', '"')
        case '\\n': result = append(result, '\\\\', 'n')
        case '\\r': result = append(result, '\\\\', 'r')
        case '\\t': result = append(result, '\\\\', 't')
        default: result = append(result, text[i])
        }
    }
    return string(result)
}`,tests:[{args:['a"b'],expected:'a\\"b'},{args:[`a
b`],expected:"a\\nb"},{args:[""],expected:""},{args:["a\\b"],expected:"a\\\\b"}]}),a({language:"go",id:"god-s6-shutdown-order",title:"Reverse shutdown order",statement:"Given resource names in acquisition order, return them in shutdown order separated by commas. Shutdown releases the most recently acquired resource first.",difficulty:"Easy",functionName:"shutdownOrder",params:[{name:"resources",type:"string[]"}],returns:{type:"string"},tags:["Go","Shutdown","Composition"],examples:[{input:'resources = ["db", "cache", "server"]',output:'"server,cache,db"'},{input:"resources = []",output:'""'}],constraints:["0 <= resources.length <= 10000"],hints:["Walk the slice backwards.","Join with commas without a trailing comma.","Empty input returns an empty string."],explanation:"Shutdown is the reverse of acquisition, like deferred calls. Releasing in reverse order preserves dependencies between resources.",starter:`func shutdownOrder(resources []string) string {
    // Write your solution here.
    return ""
}`,solution:`func shutdownOrder(resources []string) string {
    result := ""
    for i := len(resources) - 1; i >= 0; i-- {
        if len(result) > 0 {
            result += ","
        }
        result += resources[i]
    }
    return result
}`,tests:[{args:[["db","cache","server"]],expected:"server,cache,db"},{args:[[]],expected:""},{args:[["only"]],expected:"only"},{args:[["a","b"]],expected:"b,a"}]}),a({language:"go",id:"god-s6-token-bucket",title:"Spend from a token bucket",statement:"A bucket starts full with capacity tokens. Each of the costs is spent in order if enough tokens remain; otherwise that cost is skipped. Return the tokens left.",difficulty:"Medium",functionName:"tokenBucket",params:[{name:"capacity",type:"integer"},{name:"costs",type:"integer[]"}],returns:{type:"integer"},tags:["Go","Rate limiting","State"],examples:[{input:"capacity = 5, costs = [2, 4, 1]",output:"2"},{input:"capacity = 0, costs = [1]",output:"0"}],constraints:["-1,000,000 <= capacity <= 1,000,000","0 <= costs.length <= 100000","Costs are non-negative."],hints:["Start with capacity tokens, minimum zero.","Spend only when cost <= remaining.","Skip costs that do not fit."],explanation:"A token bucket checks the balance before each spend. Skipping an unaffordable request leaves the balance unchanged, unlike a partial spend.",starter:`func tokenBucket(capacity int, costs []int) int {
    // Write your solution here.
    return 0
}`,solution:`func tokenBucket(capacity int, costs []int) int {
    if capacity < 0 {
        capacity = 0
    }
    remaining := capacity
    for _, cost := range costs {
        if cost >= 0 && cost <= remaining {
            remaining -= cost
        }
    }
    return remaining
}`,tests:[{args:[5,[2,4,1]],expected:2},{args:[0,[1]],expected:0},{args:[3,[1,1,1]],expected:0},{args:[10,[]],expected:10}]}),a({language:"go",id:"god-s6-field-mask",title:"Mask a secret field",statement:'For a line of the form "key=value", return "key=***" when key is "token", "password", or "secret". Return the line unchanged otherwise.',difficulty:"Easy",functionName:"maskField",params:[{name:"line",type:"string"}],returns:{type:"string"},tags:["Go","Security","Redaction"],examples:[{input:'line = "token=abc"',output:'"token=***"'},{input:'line = "user=ada"',output:'"user=ada"'}],constraints:["0 <= line.length <= 10000"],hints:["Find the first equals sign.","Compare the key exactly.","Replace only the value after the equals sign."],explanation:"Redaction belongs at the logging boundary. Matching the key, not a substring of the value, avoids masking innocent data.",starter:`func maskField(line string) string {
    // Write your solution here.
    return ""
}`,solution:`func maskField(line string) string {
    index := -1
    for i := 0; i < len(line); i++ {
        if line[i] == '=' {
            index = i
            break
        }
    }
    if index < 0 {
        return line
    }
    key := line[:index]
    if key == "token" || key == "password" || key == "secret" {
        return key + "=***"
    }
    return line
}`,tests:[{args:["token=abc"],expected:"token=***"},{args:["user=ada"],expected:"user=ada"},{args:["password="],expected:"password=***"},{args:["secret=1"],expected:"secret=***"}]})];var w=[...L,...H,...J,..._,...V,...K],R=[...Q,...$,...X,...Y,...Z,...ee],te=new Set(w.map(r=>r.id)),M=new Set(R.map(r=>r.id)),pe=new Map(w.map(r=>[r.id,r]));if(te.size!==w.length)throw new Error("Go: The Deep Path has duplicate tutorial ids.");if(M.size!==R.length)throw new Error("Go: The Deep Path has duplicate problem ids.");if(w.length!==36)throw new Error("Go: The Deep Path needs exactly 36 seminars.");if(R.length!==72)throw new Error("Go: The Deep Path needs exactly 72 problems.");if(w.reduce((r,i)=>r+i.minutes,0)!==4320)throw new Error("Go: The Deep Path must contain 4,320 seminar minutes.");for(let r of w)if(!M.has(r.problem))throw new Error(`Go: The Deep Path tutorial ${r.id} links missing problem ${r.problem}.`);var ne=[{title:"Stage 1 \xB7 The machine and the model",summary:"Toolchain, values, functions, control flow, errors, and packages. Six seminars that make the compiler and the runtime predictable before the data structures arrive.",tutorials:["god-01-toolchain","god-02-values","god-03-functions","god-04-control","god-05-errors","god-06-packages"],problems:["god-module-path","god-clamp-byte","god-repeat-text","god-fizz-count","god-safe-index","god-qualified-symbol","god-s1-rotate-left","god-s1-token-budget","god-s1-gcd","god-s1-isbn","god-s1-score-bucket","god-s1-binary-gap"]},{title:"Stage 2 \xB7 Data and abstraction",summary:"Arrays and slices, maps, strings, structs, interfaces, and generics. Learn to shape data first, then choose the abstraction that makes the shape obvious.",tutorials:["god-07-arrays-slices","god-08-maps","god-09-strings","god-10-structs","god-11-interfaces","god-12-generics"],problems:["god-compact-zeros","god-first-unique","god-rune-length","god-rect-area","god-shape-area","god-max-of","god-s2-pair-sum","god-s2-matrix-diagonal","god-s2-caesar","god-s2-mode","god-s2-chunk","god-s2-compress"]},{title:"Stage 3 \xB7 Architecture and evidence",summary:"Pointers, composition, error architecture, testing, modules, and encoding. The stage where a program becomes a system with boundaries you can defend.",tutorials:["god-13-pointers","god-14-composition","god-15-error-architecture","god-16-testing","god-17-modules","god-18-encoding"],problems:["god-swap-ends","god-describe-embedded","god-classify-error","god-pass-rate","god-canonical-import","god-json-kind","god-s3-dedupe","god-s3-quote","god-s3-semver-compare","god-s3-error-code","god-s3-validate-field","god-s3-merge-intervals"]},{title:"Stage 4 \xB7 Concurrency and ownership",summary:"Goroutines, channels, select, synchronization, context, and pipelines. Every goroutine gets an owner, every channel gets a closer, and every wait gets an exit.",tutorials:["god-19-goroutines","god-20-channels","god-21-select","god-22-sync","god-23-context","god-24-concurrency-patterns"],problems:["god-worker-chunks","god-channel-sum","god-select-first","god-transfer","god-deadline-class","god-pipeline-sum","god-s4-fan-in","god-s4-bounded-sum","god-s4-round-robin","god-s4-merge-results","god-s4-cancel-count","god-s4-retry-budget"]},{title:"Stage 5 \xB7 Services and operations",summary:"I/O, HTTP, SQL, CLI tools, observability, and builds. The boundary work that turns a correct program into something a team can run and diagnose.",tutorials:["god-25-io","god-26-http","god-27-sql","god-28-cli","god-29-observability","god-30-build"],problems:["god-line-count","god-status-class","god-sql-placeholders","god-flag-value","god-log-level","god-platform-tag","god-s5-csv-fields","god-s5-parse-duration","god-s5-header","god-s5-env-lookup","god-s5-bytes-human","god-s5-retry-after"]},{title:"Stage 6 \xB7 Expert Go and capstone",summary:"Reflection, unsafe, advanced generics, measured performance, security, and a capstone service. The final stage is about judgment: when to use the sharp tool, and how to prove it was worth it.",tutorials:["god-31-reflection","god-32-unsafe","god-33-advanced-generics","god-34-performance","god-35-security","god-36-capstone"],problems:["god-tag-name","god-byte-sum","god-iterator-sum","god-dedupe-sorted","god-constant-equal","god-route-status","god-s6-safe-path","god-s6-retry-plan","god-s6-json-escape","god-s6-shutdown-order","god-s6-token-bucket","god-s6-field-mask"]}],W=new Set,N=new Set;for(let[r,i]of ne.entries()){if(i.tutorials.length!==6)throw new Error(`Go: The Deep Path stage ${r+1} needs six seminars.`);if(i.problems.length!==12)throw new Error(`Go: The Deep Path stage ${r+1} needs twelve problems.`);if(new Set(i.tutorials).size!==i.tutorials.length)throw new Error(`Go: The Deep Path stage ${r+1} repeats a seminar.`);if(new Set(i.problems).size!==i.problems.length)throw new Error(`Go: The Deep Path stage ${r+1} repeats a problem.`);for(let h of i.tutorials){if(!te.has(h))throw new Error(`Go: The Deep Path stage ${r+1} references missing tutorial ${h}.`);if(W.has(h))throw new Error(`Go: The Deep Path assigns tutorial ${h} to more than one stage.`);W.add(h)}for(let h of i.problems){if(!M.has(h))throw new Error(`Go: The Deep Path stage ${r+1} references missing problem ${h}.`);if(N.has(h))throw new Error(`Go: The Deep Path assigns problem ${h} to more than one stage.`);N.add(h)}let u=i.tutorials.map(h=>pe.get(h).problem);if(new Set(u).size!==6)throw new Error(`Go: The Deep Path stage ${r+1} must have one distinct primary problem per seminar.`);for(let h of u)if(!i.problems.includes(h))throw new Error(`Go: The Deep Path stage ${r+1} omits primary problem ${h}.`);if(i.problems.filter(h=>!u.includes(h)).length!==6)throw new Error(`Go: The Deep Path stage ${r+1} needs exactly six challenge problems.`)}if(W.size!==w.length)throw new Error("Go: The Deep Path must assign every seminar to a stage.");if(N.size!==R.length)throw new Error("Go: The Deep Path must assign every problem to a stage.");var At=U({id:"go-deep-path",title:"Go: The Deep Path",description:"A 36-seminar Go course for people who want the language, not a tour: 72 hours of toolchain, values, functions, data structures, errors, testing, modules, concurrency, I/O, HTTP, SQL, observability, builds, reflection, unsafe code, performance, security, and a capstone service. Every seminar carries multiple runnable programs, a deliberate compile error, quizzes, an editable lab, free-recall practice, a 120-minute plan, and a graded problem; every stage adds six challenge problems.",problems:R,tutorials:w,paths:[{id:"go-deep",title:"Go: The Deep Path",summary:"Thirty-six deep seminars from the first go command to a tested, observable service. Every seminar pairs a precise mental model with runnable programs, a compile error to read, free-recall practice, a Book map, and a graded problem; every stage adds six challenge problems.",language:"go",level:"beginner",stages:ne}]});export{At as a};

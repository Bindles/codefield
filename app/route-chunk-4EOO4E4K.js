import"./route-chunk-UGI44BVU.js";var n=[{name:"strings.ToUpper",description:"Returns a copy with Unicode letters mapped to uppercase.",example:'strings.ToUpper("hello")',insert:`package main
import ("fmt"; "strings")
func main() { fmt.Println(strings.ToUpper("hello")) }`},{name:"strings.Split",description:"Splits a string around a separator and returns a slice.",example:'strings.Split("a,b,c", ",") // [a b c]',insert:`package main

import (
    "fmt"
    "strings"
)

func main() {
    parts := strings.Split("a,b,c", ",")
    fmt.Println(parts)
}`},{name:"strings.Join",description:"Joins a slice of strings with a separator.",example:'strings.Join([]string{"a", "b"}, "-") // a-b',insert:`package main

import (
    "fmt"
    "strings"
)

func main() {
    fmt.Println(strings.Join([]string{"a", "b"}, "-"))
}`},{name:"strings.TrimSpace",description:"Returns a copy without leading or trailing whitespace.",example:'strings.TrimSpace("  hi  ") // hi',insert:`package main

import (
    "fmt"
    "strings"
)

func main() {
    fmt.Println(strings.TrimSpace("  hi  "))
}`},{name:"strconv.Itoa",description:"Formats an int as a base-10 string.",example:'strconv.Itoa(42) // "42"',insert:`package main

import (
    "fmt"
    "strconv"
)

func main() {
    fmt.Println(strconv.Itoa(42))
}`},{name:"fmt.Println",description:"Writes its arguments to standard output followed by a newline.",example:'fmt.Println("hello")',insert:`package main

import "fmt"

func main() {
    fmt.Println("hello")
}`},{name:"len",description:"Returns the length of a string, slice, array, map or channel. String length is in bytes.",example:"len([]int{1, 2, 3}) // 3",insert:`package main

import "fmt"

func main() {
    fmt.Println(len("hello"), len([]int{1, 2, 3}))
}`},{name:"append",description:"Returns a slice with one or more values appended. Assign the result back.",example:"items = append(items, 3)",insert:`package main

import "fmt"

func main() {
    items := []int{1, 2}
    items = append(items, 3)
    fmt.Println(items)
}`},{name:"sort.Ints",description:"Sorts a slice of ints in place in ascending order.",example:"sort.Ints(values)",insert:`package main

import (
    "fmt"
    "sort"
)

func main() {
    values := []int{3, 1, 2}
    sort.Ints(values)
    fmt.Println(values)
}`}];export{n as docs};

import"./route-chunk-UGI44BVU.js";var e=[{name:"String.ToUpper",description:"Returns an uppercase copy.",example:'"hello".ToUpper()',insert:`using System;
Console.WriteLine("hello".ToUpper());`},{name:"Console.WriteLine",static:!0,description:"Writes a line of output followed by a newline.",example:'Console.WriteLine("Hello");',insert:`using System;
Console.WriteLine("Hello");`},{name:"String.Length",description:"Gets the number of UTF-16 code units in the string. It is a property, not a method.",example:'"hello".Length // 5',insert:`using System;
Console.WriteLine("hello".Length);`},{name:"String.Substring",description:"Returns a substring starting at an index, optionally limited to a length.",example:'"hello".Substring(1, 3) // ell',insert:`using System;
Console.WriteLine("hello".Substring(1, 3));`},{name:"List.Add",description:"Appends an item to a List<T>, increasing Count. The method returns void.",example:'items.Add("third");',insert:`using System;
using System.Collections.Generic;

var items = new List<string> { "first" };
items.Add("second");
Console.WriteLine(string.Join(", ", items));`},{name:"Dictionary.Add",description:"Adds a key and value. Use the indexer or TryAdd when duplicate keys are possible.",example:'counts.Add("a", 1);',insert:`using System;
using System.Collections.Generic;

var counts = new Dictionary<string, int>();
counts.Add("a", 1);
Console.WriteLine(counts["a"]);`},{name:"Enumerable.Select",static:!0,description:"Projects each element through a selector. LINQ is lazy until enumerated.",example:"items.Select(item => item.Length)",insert:`using System;
using System.Linq;

var lengths = new[] { "a", "bb" }.Select(text => text.Length).ToArray();
Console.WriteLine(string.Join(", ", lengths));`},{name:"String.Join",static:!0,description:"Joins values with a separator between each pair.",example:'string.Join(", ", items)',insert:`using System;
Console.WriteLine(string.Join(", ", new[] { "a", "b" }));`},{name:"int.Parse",static:!0,description:"Parses a numeric string and throws FormatException when it is not valid.",example:'int.Parse("42") // 42',insert:`using System;
Console.WriteLine(int.Parse("42"));`},{name:"StringBuilder.Append",description:"Appends text to a mutable buffer and returns the builder for chaining.",example:'builder.Append("hi");',insert:`using System;
using System.Text;

var builder = new StringBuilder();
builder.Append("hello").Append(" world");
Console.WriteLine(builder);`}];export{e as docs};

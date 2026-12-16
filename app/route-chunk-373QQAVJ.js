import"./route-chunk-UGI44BVU.js";var e=[{name:"str.upper",description:"Returns an uppercase copy.",example:'"hello".upper()  # HELLO',insert:'print("hello".upper())'},{name:"list.append",description:"Adds an item to the end of a list in place.",example:`items = [1, 2]
items.append(3)  # [1, 2, 3]`,insert:`items = [1, 2]
items.append(3)
print(items)`},{name:"str.split",description:"Splits a string around a separator and returns a list.",example:'"a,b,c".split(",")  # ["a", "b", "c"]',insert:'print("a,b,c".split(","))'},{name:"str.join",description:"Joins an iterable of strings with this string as the separator.",example:'"-".join(["a", "b"])  # "a-b"',insert:'print("-".join(["a", "b"]))'},{name:"str.strip",description:"Returns a copy without leading and trailing whitespace.",example:'"  hi  ".strip()  # "hi"',insert:'print("  hi  ".strip())'},{name:"dict.get",description:"Returns the value for a key, or a default when the key is missing.",example:'counts.get("a", 0)',insert:`counts = {"a": 2}
print(counts.get("a", 0))
print(counts.get("b", 0))`},{name:"list.sort",description:"Sorts a list in place. Pass reverse=True for descending order.",example:"items.sort()",insert:`items = [3, 1, 2]
items.sort()
print(items)`},{name:"set.add",description:"Adds an element to a set. Adding an existing element has no effect.",example:'seen.add("a")',insert:`seen = set()
seen.add("a")
seen.add("a")
print(seen)`},{name:"enumerate",description:"Yields index and value pairs while iterating.",example:`for i, value in enumerate(["a", "b"]):
    print(i, value)`,insert:`for i, value in enumerate(["a", "b"]):
    print(i, value)`},{name:"zip",description:"Iterates over several iterables in parallel, stopping at the shortest one.",example:'list(zip([1, 2], ["a", "b"]))',insert:'print(list(zip([1, 2], ["a", "b"])))'}];export{e as docs};

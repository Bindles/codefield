import{c as e,f as t}from"./route-chunk-R2DCRYAH.js";var n={format:"open-learning-pack",version:2,id:"fix-it-pack",title:"Fix-It Pack: Five Debug Repairs",description:"Five small Python programs with real bugs: an off-by-one loop, a wrong branch boundary, an alias mutation, a missing return, and a bad boundary guard.",language:"python",level:"beginner",tags:["Codefield 2.0","Python","Debugging","Stage 2"],authors:[{name:"Codefield Learning"}],license:"CC-BY-4.0",locale:"en",revision:1,createdAt:"2026-12-18",updatedAt:"2026-12-18",metadata:{kind:"project",stage:2,spec:"docs/codefield-2.0-spec.md"},glossary:[{term:"boundary",definition:"An edge input such as an empty list, one item, or a value exactly on a threshold.",aliases:["edge case"],seeAlso:["alias"]},{term:"alias",definition:"A second name that points at the same mutable list or object.",aliases:[],seeAlso:["boundary"]}],concepts:[{id:"arrays-and-loops",title:"Arrays and loops",summary:"Visit every item exactly once with a loop whose bounds match the data.",stage:1,prerequisites:[],languageNeutral:!0,misconceptions:["A loop bound of len(items) - 1 still visits every item."],resourceRefs:["https://docs.python.org/3/tutorial/controlflow.html#for-statements"]},{id:"functions-and-scope",title:"Functions, returns, and scope",summary:"Use parameters as inputs and return a value to the caller.",stage:1,prerequisites:[],languageNeutral:!0,misconceptions:["Printing a value inside a function returns it to the caller."],resourceRefs:["https://docs.python.org/3/tutorial/controlflow.html#defining-functions"]},{id:"tracing-state",title:"Trace state line by line",summary:"Track variable values and branch choices step by step.",stage:2,prerequisites:["arrays-and-loops","functions-and-scope"],languageNeutral:!0,misconceptions:["A trace only needs the final output, not each state change."],resourceRefs:["https://pythontutor.com/render.html"]},{id:"aliasing-and-references",title:"Aliasing and shared references",summary:"Copy a list before changing it when the caller still needs the original.",stage:2,prerequisites:["tracing-state"],languageNeutral:!0,misconceptions:["Assigning a list to a new variable makes an independent copy."],resourceRefs:["https://docs.python.org/3/faq/programming.html#how-do-i-copy-an-object-in-python"]},{id:"debugging-with-tests",title:"Debug with a failing test and a trace",summary:"Reproduce a failure, isolate the cause, fix it, and keep tests as proof.",stage:2,prerequisites:["tracing-state","functions-and-scope"],languageNeutral:!0,misconceptions:["Changing code until one sample passes is the same as finding the cause."],resourceRefs:["https://pythontutor.com/render.html"]}],tutorials:[{id:"fix-off-by-one",title:"Repair 1: The loop that stops one item early",summary:"Find the off-by-one loop bound that makes a three-item list count as two.",language:"python",level:"beginner",minutes:10,tags:["Python","Loops","Off-by-one"],objectives:["Predict the output of a loop with a wrong bound.","Explain why range(len(items) - 1) misses the last index.","Repair count_items so every item counts and an empty list returns 0."],prerequisites:[],conceptIds:["arrays-and-loops","tracing-state","debugging-with-tests"],sections:[{type:"prose",text:"An off-by-one loop stops one step too early or one step too late. Write down the indexes the loop visits before you change a line."},{type:"code",code:`def count_items(items):
    total = 0
    for i in range(len(items) - 1):
        total += 1
    return total

print(count_items([3, 6, 9]))`,language:"python",label:"Buggy version",caption:"The list has three items. Run it and check whether the count matches.",runnable:!0},{type:"code",code:`def count_items(items):
    total = 0
    for i in range(len(items)):
        total += 1
    return total

print(count_items([3, 6, 9]))`,language:"python",label:"Fixed version",caption:"range(len(items)) visits indexes 0, 1, and 2, then stops.",runnable:!0},{type:"quiz",question:"What does the buggy count_items print for [3, 6, 9]?",options:["2","3","9"],answer:0,explain:"range(3 - 1) is range(2), so the loop visits only indexes 0 and 1. The count is 2."},{type:"retrieval",title:"Boundary test",prompt:"Which two inputs catch an off-by-one count loop fastest?",hint:"Use a list with one item and a list with no items.",answer:"A one-item list should return 1, and an empty list should return 0. A three-item list should return 3."}],steps:[{id:"read-bug",type:"read",title:"Read the failing program",prompt:"Read the buggy count_items before changing it.",conceptId:"arrays-and-loops",required:!0},{id:"predict-count",type:"predict",title:"Predict the count",prompt:"What does the buggy version print for [3, 6, 9]?",conceptId:"arrays-and-loops",required:!0},{id:"trace-index",type:"trace",title:"Trace the last index",prompt:"Which index does range(len(items) - 1) visit last when items has 3 elements?",conceptId:"tracing-state",required:!0},{id:"debug-range",type:"debug",title:"Repair the loop bound",prompt:"Change the loop so [3, 6, 9] returns 3 and [] returns 0.",conceptId:"debugging-with-tests",required:!0},{id:"explain-miss",type:"explain",title:"Explain the missed item",prompt:"Why does range(len(items) - 1) leave one item out?",conceptId:"debugging-with-tests",required:!0},{id:"check-count",type:"quiz",title:"Check the bound",prompt:"For a list of length n, how many times does range(n - 1) run?",conceptId:"arrays-and-loops",required:!0}],traceFixtures:[{id:"off-by-one-buggy-trace",conceptId:"debugging-with-tests",language:"python",code:`def count_items(items):
    total = 0
    for i in range(len(items) - 1):
        total += 1
    return total

print(count_items([3, 6, 9]))`,expected:{output:"2",minSteps:4,facts:["range(3 - 1) is range(2), so the loop visits indexes 0 and 1 only","total ends at 2 and the program prints 2"]}}],practice:[{id:"practice-fix-off-by-one",kind:"debug",prompt:"Fix count_items so it counts every item in the list. Use the failing tests to check the boundary.",conceptId:"debugging-with-tests",language:"python",starter:`def count_items(items):
    total = 0
    for i in range(len(items) - 1):
        total += 1
    return total
`,solution:`def count_items(items):
    total = 0
    for i in range(len(items)):
        total += 1
    return total
`,hints:["Start with a one-item list. count_items([7]) should return 1, not 0.","Check the loop range. range(len(items) - 1) stops before the last index."],tests:[{args:[[3,6,9]],expected:3},{args:[[]],expected:0},{args:[[7]],expected:1}],answer:"",options:[],rubric:["Uses a loop that visits every index","Returns 0 for an empty list"]}],hints:[{level:1,text:"Write the indexes the loop visits for [3, 6, 9].",evidence:"traceFixtures[0]"},{level:2,text:"range(2) yields 0 and 1. Which index is missing for a list of three items?",evidence:"sections[1]"},{level:3,text:"Remove the - 1 from the range call, then test [] and [7].",evidence:"practice[0].tests"}]},{id:"fix-wrong-branch",title:"Repair 2: The branch that misses the boundary",summary:"Repair a strict comparison that gives the wrong answer when the total is exactly 50.",language:"python",level:"beginner",minutes:8,tags:["Python","Branches","Boundary"],objectives:["Predict which branch runs when total equals 50.","Change a strict comparison to include the boundary value.","Test 49, 50, and 51 to prove the branch is right."],prerequisites:["fix-off-by-one"],conceptIds:["functions-and-scope","tracing-state","debugging-with-tests"],sections:[{type:"prose",text:"A branch can be in the right place and still use the wrong comparison. Pick a value exactly on the boundary and ask which path it takes."},{type:"code",code:`def shipping_cost(total):
    if total > 50:
        return 0
    return 5

print(shipping_cost(50))`,language:"python",label:"Buggy version",caption:"Free shipping starts at 50 or more. Test the exact value 50.",runnable:!0},{type:"code",code:`def shipping_cost(total):
    if total >= 50:
        return 0
    return 5

print(shipping_cost(50))`,language:"python",label:"Fixed version",caption:"With >=, an order of 50 takes the free-shipping branch.",runnable:!0},{type:"quiz",question:"What does the buggy shipping_cost(50) return?",options:["0","5","50"],answer:1,explain:"50 > 50 is false, so the condition is skipped and the function returns 5."},{type:"retrieval",title:"Say the rule",prompt:"When should you use > and when should you use >=?",hint:"Say whether the boundary value belongs inside the condition.",answer:"Use >= when the boundary value should satisfy the condition, as in '50 or more'. Use > when the boundary value should not satisfy it."}],steps:[{id:"read-rule",type:"read",title:"Read the shipping rule",prompt:"Free shipping applies when total is 50 or more.",conceptId:"functions-and-scope",required:!0},{id:"predict-50",type:"predict",title:"Predict the boundary result",prompt:"What does the buggy version return for total = 50?",conceptId:"functions-and-scope",required:!0},{id:"trace-branch",type:"trace",title:"Trace the condition",prompt:"Is 50 > 50 true or false, and which return runs next?",conceptId:"tracing-state",required:!0},{id:"debug-compare",type:"debug",title:"Repair the comparison",prompt:"Change the condition so 50 gets free shipping while 49 still pays 5.",conceptId:"debugging-with-tests",required:!0},{id:"explain-boundary",type:"explain",title:"Explain the boundary",prompt:"Why is > wrong for a rule that includes 50?",conceptId:"debugging-with-tests",required:!0},{id:"check-branch",type:"quiz",title:"Check the rule",prompt:"Which values should your tests include for this boundary?",conceptId:"debugging-with-tests",required:!0}],traceFixtures:[{id:"wrong-branch-buggy-trace",conceptId:"debugging-with-tests",language:"python",code:`def shipping_cost(total):
    if total > 50:
        return 0
    return 5

print(shipping_cost(50))`,expected:{output:"5",minSteps:3,facts:["50 > 50 is false so the if branch is skipped","the function returns 5 and the program prints 5"]}}],practice:[{id:"practice-fix-wrong-branch",kind:"debug",prompt:"Fix shipping_cost so orders of 50 or more cost 0 and orders below 50 cost 5.",conceptId:"debugging-with-tests",language:"python",starter:`def shipping_cost(total):
    if total > 50:
        return 0
    return 5
`,solution:`def shipping_cost(total):
    if total >= 50:
        return 0
    return 5
`,hints:["Test the exact boundary value 50. It should return 0.","The rule says '50 or more', so the comparison must include 50."],tests:[{args:[50],expected:0},{args:[49],expected:5},{args:[51],expected:0}],answer:"",options:[],rubric:["Returns 0 at the boundary value 50","Keeps 49 at cost 5"]}],hints:[{level:1,text:"Evaluate 50 > 50 by hand. Is it true?",evidence:"sections[1]"},{level:2,text:"The condition should be true when total equals 50.",evidence:"steps[2]"},{level:3,text:"Replace > with >= and check 49, 50, and 51.",evidence:"practice[0].tests"}]},{id:"fix-alias-mutation",title:"Repair 3: The copy that changes the original",summary:"Repair a list alias so appending to a copy leaves the caller's list unchanged.",language:"python",level:"beginner",minutes:10,tags:["Python","Lists","Aliasing"],objectives:["Predict why prices changes after add_item runs.","Explain why copy = items creates an alias rather than a new list.","Repair append_label so the original list stays unchanged."],prerequisites:["fix-wrong-branch"],conceptIds:["aliasing-and-references","tracing-state","debugging-with-tests"],sections:[{type:"prose",text:"Assignment does not copy a list. Two names can point at the same list, so an append through one name is visible through the other."},{type:"code",code:`def add_item(items, value):
    copy = items
    copy.append(value)
    return copy

prices = [10, 20]
add_item(prices, 30)
print(prices)`,language:"python",label:"Buggy version",caption:"The caller only wanted a new list, but prices changed too.",runnable:!0},{type:"code",code:`def add_item(items, value):
    copy = list(items)
    copy.append(value)
    return copy

prices = [10, 20]
add_item(prices, 30)
print(prices)`,language:"python",label:"Fixed version",caption:"list(items) makes a new list. prices stays [10, 20].",runnable:!0},{type:"quiz",question:"What does the buggy program print for prices?",options:["[10, 20]","[10, 20, 30]","[30]"],answer:1,explain:"copy and prices name the same list, so append(30) changes prices as well."},{type:"retrieval",title:"Copy rule",prompt:"How do you make a new list before changing a copy?",hint:"Use the list() constructor or a slice.",answer:"Use copy = list(items) or copy = items[:] so the copy has its own storage."}],steps:[{id:"read-alias",type:"read",title:"Read the copy attempt",prompt:"Look at copy = items before the append.",conceptId:"aliasing-and-references",required:!0},{id:"predict-original",type:"predict",title:"Predict the original list",prompt:"After add_item(prices, 30), what does print(prices) show?",conceptId:"aliasing-and-references",required:!0},{id:"trace-names",type:"trace",title:"Trace both names",prompt:"After copy = items, do copy and items point to one list or two?",conceptId:"tracing-state",required:!0},{id:"debug-copy",type:"debug",title:"Repair the copy",prompt:"Make copy a new list so appending does not change the caller's list.",conceptId:"debugging-with-tests",required:!0},{id:"explain-alias",type:"explain",title:"Explain the alias",prompt:"Why did append on copy change prices?",conceptId:"aliasing-and-references",required:!0},{id:"check-copy",type:"quiz",title:"Check the copy",prompt:"Which expression creates a new list with the same items as items?",conceptId:"aliasing-and-references",required:!0}],traceFixtures:[{id:"alias-buggy-trace",conceptId:"debugging-with-tests",language:"python",code:`def add_item(items, value):
    copy = items
    copy.append(value)
    return copy

prices = [10, 20]
add_item(prices, 30)
print(prices)`,expected:{output:"[10, 20, 30]",minSteps:4,facts:["copy = items makes both names refer to the same list","append(30) through copy changes the list printed as prices"]}}],practice:[{id:"practice-fix-alias",kind:"debug",prompt:"Fix append_label so it returns a copy with the new label appended and leaves labels unchanged. The result reports the original length, the original list, and the new copy.",conceptId:"debugging-with-tests",language:"python",starter:`def append_label(labels, label):
    copy = labels
    before = len(copy)
    copy.append(label)
    return {"before": before, "original": labels, "copy": copy}
`,solution:`def append_label(labels, label):
    copy = list(labels)
    before = len(copy)
    copy.append(label)
    return {"before": before, "original": labels, "copy": copy}
`,hints:["Check the 'original' list after the append. It should still have the old items.","copy = labels makes an alias. Use copy = list(labels) to make a new list."],tests:[{args:[["a","b"],"new"],expected:{before:2,original:["a","b"],copy:["a","b","new"]}},{args:[[],"x"],expected:{before:0,original:[],copy:["x"]}}],answer:"",options:[],rubric:["Copies the list before appending","Leaves the caller's list unchanged"]}],hints:[{level:1,text:"Ask whether copy and labels are two names for one list or two lists.",evidence:"traceFixtures[0]"},{level:2,text:"List assignment shares the same object. Find a way to make a shallow copy.",evidence:"sections[1]"},{level:3,text:"Use list(labels), then append to the copy and test the 'original' field.",evidence:"practice[0].tests"}]},{id:"fix-missing-return",title:"Repair 4: The function that prints instead of returns",summary:"Repair a function that computes a total but hands back None to the caller.",language:"python",level:"beginner",minutes:8,tags:["Python","Functions","Return"],objectives:["Predict what a function returns when it has no return statement.","Explain the difference between printing and returning.","Repair total_scores so the caller receives the total."],prerequisites:["fix-alias-mutation"],conceptIds:["functions-and-scope","tracing-state","debugging-with-tests"],sections:[{type:"prose",text:"A function without a return statement still gives the caller a value: None. Print shows a value on screen; return hands it to the code that called the function."},{type:"code",code:`def total_scores(scores):
    total = 0
    for score in scores:
        total += score

print(total_scores([4, 6]))`,language:"python",label:"Buggy version",caption:"total is updated, but the caller receives None.",runnable:!0},{type:"code",code:`def total_scores(scores):
    total = 0
    for score in scores:
        total += score
    return total

print(total_scores([4, 6]))`,language:"python",label:"Fixed version",caption:"return total hands 10 back to print.",runnable:!0},{type:"quiz",question:"What does the buggy program print?",options:["10","None","0"],answer:1,explain:"No return statement runs, so Python returns None and print shows None."},{type:"retrieval",title:"Print or return",prompt:"State the difference between print(total) and return total.",hint:"One shows a value; the other hands it back to the caller.",answer:"print(total) displays a value and returns None. return total ends the function and gives total to the caller."}],steps:[{id:"read-function",type:"read",title:"Read the function",prompt:"Check whether total_scores has a return statement.",conceptId:"functions-and-scope",required:!0},{id:"predict-none",type:"predict",title:"Predict the printed value",prompt:"What does the buggy program print for total_scores([4, 6])?",conceptId:"functions-and-scope",required:!0},{id:"trace-return",type:"trace",title:"Trace the end of the function",prompt:"What value reaches the caller when the function ends without return?",conceptId:"tracing-state",required:!0},{id:"debug-return",type:"debug",title:"Add the missing return",prompt:"Make total_scores return the sum of the scores, including 0 for an empty list.",conceptId:"debugging-with-tests",required:!0},{id:"explain-print",type:"explain",title:"Explain print vs return",prompt:"Why would adding print(total) inside the function still not fix it?",conceptId:"functions-and-scope",required:!0},{id:"check-return",type:"quiz",title:"Check the result",prompt:"What does total_scores([5]) return after the fix?",conceptId:"functions-and-scope",required:!0}],traceFixtures:[{id:"missing-return-buggy-trace",conceptId:"debugging-with-tests",language:"python",code:`def total_scores(scores):
    total = 0
    for score in scores:
        total += score

print(total_scores([4, 6]))`,expected:{output:"None",minSteps:3,facts:["the loop updates total to 10 inside the function","no return statement runs, so the caller receives None and prints None"]}}],practice:[{id:"practice-fix-missing-return",kind:"debug",prompt:"Fix total_scores so it returns the sum of the scores. An empty list should return 0.",conceptId:"debugging-with-tests",language:"python",starter:`def total_scores(scores):
    total = 0
    for score in scores:
        total += score
`,solution:`def total_scores(scores):
    total = 0
    for score in scores:
        total += score
    return total
`,hints:["Run total_scores([4, 6]) in your head. What value does the caller get?","Add return total after the loop so the caller receives the accumulated sum."],tests:[{args:[[4,6]],expected:10},{args:[[]],expected:0},{args:[[5]],expected:5}],answer:"",options:[],rubric:["Returns total after the loop","Returns 0 for an empty list"]}],hints:[{level:1,text:"Look for the line that hands a value back to the caller.",evidence:"sections[1]"},{level:2,text:"The total is ready after the loop. Add a line that sends it out of the function.",evidence:"steps[2]"},{level:3,text:"Put return total after the loop ends, then test [[]] and [[5]].",evidence:"practice[0].tests"}]},{id:"fix-bad-boundary",title:"Repair 5: The guard that rejects a one-item list",summary:"Repair a boundary condition that returns None when the list has exactly one item.",language:"python",level:"beginner",minutes:8,tags:["Python","Boundary","Lists"],objectives:["Predict the result for a one-item list.","Change a length guard from > 1 to > 0.","Test an empty list, one item, and several items."],prerequisites:["fix-missing-return"],conceptIds:["arrays-and-loops","tracing-state","debugging-with-tests"],sections:[{type:"prose",text:"A guard decides whether the safe path runs. If the guard uses > 1, a list with exactly one item takes the unsafe default path."},{type:"code",code:`def last_item(items):
    if len(items) > 1:
        return items[len(items) - 1]
    return None

print(last_item([4]))`,language:"python",label:"Buggy version",caption:"A one-item list should return its only item. Check what happens instead.",runnable:!0},{type:"code",code:`def last_item(items):
    if len(items) > 0:
        return items[-1]
    return None

print(last_item([4]))`,language:"python",label:"Fixed version",caption:"len(items) > 0 accepts a one-item list; [] still returns None.",runnable:!0},{type:"quiz",question:"What does the buggy last_item([4]) return?",options:["4","None","[]"],answer:1,explain:"len([4]) is 1, and 1 > 1 is false, so the function returns None."},{type:"retrieval",title:"Boundary triple",prompt:"Which three inputs should test a last_item function?",hint:"Think about no items, exactly one item, and many items.",answer:"Test [], [4], and [1, 2, 3]. The results should be None, 4, and 3."}],steps:[{id:"read-guard",type:"read",title:"Read the guard",prompt:"Look at the condition that decides whether items[-1] runs.",conceptId:"arrays-and-loops",required:!0},{id:"predict-single",type:"predict",title:"Predict the one-item result",prompt:"What does last_item([4]) return before the fix?",conceptId:"arrays-and-loops",required:!0},{id:"trace-guard",type:"trace",title:"Trace the guard",prompt:"For [4], what is len(items), is len(items) > 1 true, and what returns?",conceptId:"tracing-state",required:!0},{id:"debug-guard",type:"debug",title:"Repair the guard",prompt:"Make [4] return 4, [1, 2, 3] return 3, and [] return None.",conceptId:"debugging-with-tests",required:!0},{id:"explain-boundary",type:"explain",title:"Explain the boundary",prompt:"Why does len(items) > 1 reject a one-item list?",conceptId:"debugging-with-tests",required:!0},{id:"check-boundary",type:"quiz",title:"Check the guard",prompt:"Which guard lets every non-empty list reach items[-1]?",conceptId:"arrays-and-loops",required:!0}],traceFixtures:[{id:"bad-boundary-buggy-trace",conceptId:"debugging-with-tests",language:"python",code:`def last_item(items):
    if len(items) > 1:
        return items[len(items) - 1]
    return None

print(last_item([4]))`,expected:{output:"None",minSteps:3,facts:["len([4]) is 1 and 1 > 1 is false so the guard is skipped","the function reaches return None and prints None"]}}],practice:[{id:"practice-fix-bad-boundary",kind:"debug",prompt:"Fix last_item so it returns the last item of any non-empty list and returns None for an empty list.",conceptId:"debugging-with-tests",language:"python",starter:`def last_item(items):
    if len(items) > 1:
        return items[len(items) - 1]
    return None
`,solution:`def last_item(items):
    if len(items) > 0:
        return items[-1]
    return None
`,hints:["A list with one item is not empty. The guard should accept it.","Change len(items) > 1 to len(items) > 0, then test [], [4], and [1, 2, 3]."],tests:[{args:[[4]],expected:4},{args:[[1,2,3]],expected:3},{args:[[]],expected:null}],answer:"",options:[],rubric:["Accepts a one-item list","Returns None for an empty list"]}],hints:[{level:1,text:"Evaluate len([4]) > 1 by hand.",evidence:"sections[1]"},{level:2,text:"The guard only needs to reject an empty list, not a one-item list.",evidence:"steps[2]"},{level:3,text:"Use len(items) > 0 and test [], [4], and [1, 2, 3].",evidence:"practice[0].tests"}]}],projects:[],media:[{id:"fix-it-loop-diagram",type:"diagram",alt:"A debug loop: reproduce with a failing test, isolate the boundary, change one line, rerun the tests.",caption:"Each repair follows the same debug loop.",transcript:"",captions:"",src:"",tutorialId:"fix-off-by-one"}],review:[{id:"fix-it-review-off-by-one",tutorialId:"fix-off-by-one",conceptId:"arrays-and-loops",kind:"quiz",prompt:"What does the buggy count_items print for [3, 6, 9]?",options:["2","3","9"],answer:0,intervalDays:3},{id:"fix-it-review-wrong-branch",tutorialId:"fix-wrong-branch",conceptId:"functions-and-scope",kind:"predict",prompt:"A free-shipping rule starts at 50 or more. Should the branch use > or >=?",answer:">=, because the boundary value 50 must satisfy the condition.",options:[],intervalDays:3},{id:"fix-it-review-alias",tutorialId:"fix-alias-mutation",conceptId:"aliasing-and-references",kind:"spot-bug",prompt:"In `copy = items; copy.append(value)`, why does the caller's list change?",answer:"copy = items makes both names point at the same list, so append mutates the shared list. Use copy = list(items) to create a new list.",options:[],intervalDays:5},{id:"fix-it-review-missing-return",tutorialId:"fix-missing-return",conceptId:"functions-and-scope",kind:"explain",prompt:"Why does calling total_scores([4, 6]) print None before the fix?",answer:"The function computes total but has no return statement, so Python hands back None to the caller.",options:[],intervalDays:5},{id:"fix-it-review-boundary",tutorialId:"fix-bad-boundary",conceptId:"debugging-with-tests",kind:"predict",prompt:"What should last_item([]), last_item([4]), and last_item([1, 2, 3]) return?",answer:"None, 4, and 3.",options:[],intervalDays:7}],problems:[],problemSets:[],paths:[{id:"fix-it-debug-path",title:"Fix-It Pack: five repairs",summary:"Repair one bug at a time with predict, trace, debug, explain, and tests.",language:"python",level:"beginner",tags:["Codefield 2.0","Debugging"],stages:[{id:"five-repairs",title:"Five repairs",summary:"One small failing program for each core bug shape.",tutorials:["fix-off-by-one","fix-wrong-branch","fix-alias-mutation","fix-missing-return","fix-bad-boundary"],problems:[],problemSets:[]}]}]};var o=t(e(n));export{o as a};

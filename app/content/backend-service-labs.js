import {defineContentPack} from '../content-sdk.js';
import {authoredProblem} from './building-blocks.js';
import {dive, note, p, py, quiz} from './bootdev/shared.js';

const stages = [
  {
    title: 'Model the job queue',
    summary: 'Build a queue that owns its state, ranks work, and handles duplicate submissions.',
    goal: 'Explain which job runs next and why an accepted job appears once.',
    labs: [
      {
        id: 'queue-ownership', title: 'Keep state inside one queue',
        intro: 'Dispatchers need separate waiting lists. A list on the class belongs to the class; a list created in the initializer belongs to that queue. Add two queues to the same example so an accidental shared list becomes visible.',
        rule: 'Create each mutable queue inside its instance initializer.',
        trap: 'A class attribute can be read through every instance. If both queues use that list, adding to one changes what the other sees.',
        see: 'Jump to the initializer calls and step through both assignments. Then compare the two printed counts.',
        params: [{name:'names', type:'string[]'}], returns: 'integer',
        code: `class Queue:
    def __init__(self):
        self.waiting = []

    def submit(self, name):
        self.waiting.append(name)

def queueSize(names):
    primary = Queue()
    spare = Queue()
    for name in names:
        primary.submit(name)
    assert len(spare.waiting) == 0
    return len(primary.waiting)`,
        starter: `def queueSize(names):
    # Create two independent queues and submit each name to the first.
    return 0`,
        functionName:'queueSize', task:'Return the primary queue size after submitting each name. Create a separate spare queue and verify it stays empty.',
        cases:[[['map','mail'],2],[[],0],[['same','same','other'],3],[['one'],1]],
        expression:"queueSize(['map', 'mail'])", checkpointExpression:"queueSize(['map', 'mail', 'build'])", checkpointOutput:'3',
        checkpointTask:'Build a queue whose initializer owns its own list. The spare queue must stay empty while the primary accepts three jobs.',
        options:['1','2','3'],
        ask:'The primary gets map and mail. The spare gets nothing. What does the program print?', answer:1,
        hints:['Create the list with self.waiting = [] in __init__.','Append only through the primary instance. The spare assertion should still pass.'],
        recall:'What one-line change would accidentally make the list shared?', reply:'Move waiting = [] out of __init__ to the class body and keep mutating that shared list.'
      },
      {
        id:'ready-jobs', title:'Filter and rank without mutating inputs',
        intro:'The scheduler receives a snapshot of priority numbers. Positive numbers represent ready work. Keep only ready jobs and sort a new list so the original remains available to other callers. Queue order is a policy, so this example puts larger priorities first.',
        rule:'Build a fresh result from the input and keep ordering policy in a pure function.',
        trap:'Calling sort on the caller’s list changes shared state. A fresh filtered list or sorted(...) avoids that side effect.',
        see:'Step from priorities to ready to ranked. Notice that priorities retains its original order.',
        params:[{name:'priorities',type:'integer[]'}], returns:'integer[]',
        code:`def readyJobs(priorities):
    ready = [priority for priority in priorities if priority > 0]
    ranked = sorted(ready, reverse=True)
    return ranked`,
        starter:`def readyJobs(priorities):
    return priorities`, functionName:'readyJobs',
        task:'Return positive priorities in descending order, retaining duplicates. Keep the input list available in its original order.',
        cases:[[[2,0,5,-1],[5,2]],[[],[]],[[1,1,-3],[1,1]],[[9,5,7],[9,7,5]]],
        expression:'readyJobs([2, 0, 5, -1])', checkpointExpression:'readyJobs([-1, 2, 2, 6])', checkpointOutput:'[6, 2, 2]',
        checkpointTask:'Return the ready priorities in descending order. Preserve the doubled priority and skip the negative one.',
        options:['[2, 5]','[5, 2]','[5, 2, 0, -1]'],
        ask:'Given [2, 0, 5, -1], which list should the scheduler print?', answer:1,
        hints:['Filter values strictly greater than zero.','Sort the selected values with reverse=True so the largest priority comes first.'],
        recall:'How can you verify there was no mutation?',reply:'Keep a copy of the input before calling the function and assert that the input still equals the copy afterward.'
      },
      {
        id:'first-submissions', title:'De-duplicate in arrival order',
        intro:'Network retries can repeat a submission ID. The queue keeps the first arrival for each ID. A set answers whether the ID was seen, while a list keeps the original order. Together they need expected linear time and linear space.',
        rule:'Check membership before appending, then record each newly accepted ID in the set.',
        trap:'Converting directly to a set discards the arrival-order contract. Dropping repeated positions from the same list while iterating can skip entries.',
        see:'Watch seen and accepted together as the second occurrence visits the branch.',
        params:[{name:'ids',type:'string[]'}], returns:'string[]',
        code:`def firstSubmissions(ids):
    seen = set()
    accepted = []
    for job_id in ids:
        if job_id not in seen:
            seen.add(job_id)
            accepted.append(job_id)
    return accepted`,
        starter:`def firstSubmissions(ids):
    return ids`, functionName:'firstSubmissions',
        task:'Keep exactly the first occurrence of each ID in input order.',
        cases:[[['b','a','b','c'],['b','a','c']],[[],[]],[['x','x'],['x']],[['c','b','a','c'],['c','b','a']]],
        expression:`firstSubmissions(['b', 'a', 'b', 'c'])`, checkpointExpression:`firstSubmissions(['b', 'b', 'a', 'b', 'c'])`, checkpointOutput:"['b', 'a', 'c']",
        checkpointTask:'Repair duplicate submissions while keeping their arrival order.',
        options:["['a', 'b', 'c']", "['b', 'a', 'b', 'c']", "['b', 'a', 'c']"],
        ask:'Jobs arrive b, a, b, c. Which IDs enter the queue?',answer:2,
        hints:['A set can remember IDs without changing the order of a separate result list.','Append only when the ID was absent from the set.'],
        recall:'Where is the order stored?',reply:'The list holds arrival order. The set holds membership.'
      }
    ]
  },
  {
    title: 'Handle requests and retries',
    summary: 'Model routing, client backoff, and work acknowledgments using deterministic inputs.',
    goal: 'Follow a request from dispatch through an eventual success or definite stop.',
    labs: [
      {
        id:'request-routing',title:'Route by method and path together',
        intro:'Reading and mutating the same resource are different operations. A route table uses both the method and path. In this miniature API an unknown path returns 404, while a recognized path with an unsupported method returns 405. No network server is required.',
        rule:'Match both fields and distinguish unknown routes from unsupported operations on a known route.',
        trap:'Checking the path alone could send a GET to a handler that creates a job.',
        see:'Choose the condition landmarks to see which part of the request decides the return value.',
        params:[{name:'method',type:'string'},{name:'path',type:'string'}], returns:'integer',
        code:`def routeStatus(method, path):
    routes = {'/jobs': {'GET': 200, 'POST': 201}}
    if path not in routes:
        return 404
    return routes[path].get(method, 405)`,
        starter:`def routeStatus(method, path):
    if path == '/jobs':
        return 200
    return 404`, functionName:'routeStatus',
        task:'Return 200 for GET /jobs, 201 for POST /jobs, 405 for another method on /jobs, and 404 for an unknown path.',
        cases:[[['POST','/jobs'],201],[['GET','/jobs'],200],[['DELETE','/jobs'],405],[['GET','/missing'],404]],
        expression:`routeStatus('DELETE', '/jobs')`, checkpointExpression:`routeStatus('POST', '/jobs')`, checkpointOutput:'201',
        checkpointTask:'Repair the job router so POST reaches the creation handler and returns 201.',
        options:['201','404','405'],ask:'What status should DELETE /jobs produce if /jobs exists with GET and POST only?',answer:2,
        hints:['Handle the unknown path before selecting a method.','Use an explicit map for successful methods and a 405 default.'],
        recall:'Why does the route key include the method?', reply:'Handlers can perform different operations on the same resource path.'
      },
      {
        id:'retry-budget',title:'Bound a retry schedule',
        intro:'A retry budget limits load when a dependency is already struggling. Model the schedule as whole seconds, doubling from one and capping at four. These waits are a deterministic teaching example. Production clients commonly spread retries with jitter and keep a separate deadline.',
        rule:'Stop after the configured number of retries and cap each delay.',
        trap:'An unbounded loop can keep sending load during an outage. Counting the initial request as a wait also shifts the entire schedule.',
        see:'Inspect delay after each pass and stop on the first pass where the cap applies.',
        params:[{name:'retries',type:'integer'}],returns:'integer[]',
        code:`def retryDelays(retries):
    waits = []
    delay = 1
    for attempt in range(retries):
        waits.append(delay)
        delay = min(delay * 2, 4)
    return waits`,
        starter:`def retryDelays(retries):
    return [1] * retries`,functionName:'retryDelays',
        task:'Return one wait per retry, starting at 1 second, doubling until the 4-second cap. Zero retries yields an empty list.',
        cases:[[4,[1,2,4,4]],[0,[]],[1,[1]],[6,[1,2,4,4,4,4]]],
        expression:'retryDelays(4)',checkpointExpression:'retryDelays(5)',checkpointOutput:'[1, 2, 4, 4, 4]',
        checkpointTask:'Apply a 4-second cap to a five-retry schedule.',
        options:['[1, 2, 4, 4]','[1, 2, 4, 8]','[0, 1, 2, 4]'],
        ask:'What four waits does the client schedule if it caps waits at four seconds?',answer:0,
        hints:['Add the current wait before computing the next one.','Clamp the doubled wait with min(delay * 2, 4).'],
        recall:'What should decide whether a request is safe to retry?',reply:'Use the endpoint’s retry semantics. A write that may already have taken effect needs an idempotency key or another repeat-safe contract.'
      },
      {
        id:'acknowledge-work',title:'Acknowledge after completion',
        intro:'A worker acknowledges delivery after completing its work. If it reports failure before acknowledging, the broker may retry. This model consumes an ordered stream of events and lists job IDs whose latest outcome is still pending. Acknowledgments still leave a gap between a completed side effect and the broker receipt, so the work itself should tolerate duplicate delivery.',
        rule:'Only remove a delivery from pending on acknowledgment.',
        trap:'Treating failed as completed silently drops the job.',
        see:'Trace the state change where ack removes an ID and compare it with the failed branch.',
        params:[{name:'events',type:'string[]'}],returns:'string[]',
        code:`def pendingJobs(events):
    pending = {}
    for event in events:
        kind, job_id = event.split(':', 1)
        if kind == 'deliver':
            pending[job_id] = True
        elif kind == 'ack':
            pending.pop(job_id, None)
    return list(pending)`,
        starter:`def pendingJobs(events):
    return []`,functionName:'pendingJobs',
        task:'Process deliver:id, failed:id, and ack:id events. Return pending IDs in insertion order. Ignore an ack for an ID that is already absent.',
        cases:[[['deliver:a','deliver:b','failed:a','ack:b'],['a']],[[],[]],[['ack:x','deliver:x'],['x']],[['deliver:a','deliver:b','ack:a','deliver:a'],['b','a']]],
        expression:`pendingJobs(['deliver:a', 'deliver:b', 'failed:a', 'ack:b'])`,checkpointExpression:`pendingJobs(['deliver:c', 'deliver:z', 'ack:c', 'failed:z'])`,checkpointOutput:"['z']",
        checkpointTask:'Keep the failed job pending and clear the acknowledged job.',
        options:["['a']","['b']","[]"],ask:'a fails and b gets acknowledged. Which ID remains pending?',answer:0,
        hints:['Use a dictionary to track membership while keeping arrival order.','Remove on ack only. An unknown ack can use pop(id, None).'],
        recall:'How could one job still run twice after a successful side effect?',reply:'A worker can complete the side effect and crash before its acknowledgment reaches the broker.'
      }
    ]
  },
  {
    title: 'Prove the service behaves',
    summary: 'Practice service boundaries, release decisions, and incident evidence without external credentials.',
    goal: 'Reject an unauthorized change, block a failing release, and identify the slow stage of a job.',
    labs: [
      {
        id:'job-ownership',title:'Check ownership before a write',
        intro:'The service knows the actor ID from a trusted identity layer and the owner ID from storage. This exercise models only the authorization decision. An empty identity has no permission, even when the owner field is also empty.',
        rule:'Require a valid actor before comparing ownership.',
        trap:'An equality check alone treats two empty IDs as a match.',
        see:'Step through the blank identity example and watch the guard return before ownership is considered.',
        params:[{name:'actor',type:'string'},{name:'owner',type:'string'}],returns:'boolean',
        code:`def canCancel(actor, owner):
    if not actor:
        return False
    return actor == owner`,
        starter:`def canCancel(actor, owner):
    return actor == owner`,functionName:'canCancel',
        task:'Allow cancellation when the actor ID is nonempty and equals the stored owner ID.',
        cases:[[['sam','sam'],true],[['sam','lee'],false],[['',''],false],[['','lee'],false]],
        expression:`canCancel('', '')`,checkpointExpression:`canCancel('sam', 'sam')`,checkpointOutput:'True',
        checkpointTask:'Repair the guard so a real owner is permitted and two empty identities are denied.',
        options:['True','False','It raises an exception'],ask:'Both identity strings are empty. What should the guard print?',answer:1,
        hints:['Reject an empty actor first.','After the guard, return the result of comparing actor and owner.'],
        recall:'Where should the actor ID come from?',reply:'A verified identity from the service’s authentication layer.'
      },
      {
        id:'release-gate',title:'Gate a release on evidence',
        intro:'A pipeline publishes an artifact only after each required check passes. An absent result is different evidence from a pass, so the gate has three possible outputs. Fix checks in configured order so the pipeline highlights the first unresolved item consistently.',
        rule:'Require an explicit pass for every required check.',
        trap:'Treating missing statuses as successful can ship an untested change.',
        see:'Jump to the first failing condition and inspect the expected check name beside its recorded status.',
        params:[{name:'required',type:'string[]'},{name:'reports',type:'string[]'}],returns:'string',
        code:`def releaseGate(required, reports):
    status_by_check = dict(row.split(':', 1) for row in reports)
    for check in required:
        status = status_by_check.get(check)
        if status is None:
            return 'missing ' + check
        if status != 'pass':
            return 'failed ' + check
    return 'ready'`,
        starter:`def releaseGate(required, reports):
    return 'ready'`,functionName:'releaseGate',
        task:'Read reports in check:status format and return missing NAME or failed NAME for the first unresolved required check. Return ready when all required checks pass.',
        cases:[[[['lint','test'],['lint:pass']],'missing test'],[[['lint','test'],['lint:fail','test:pass']],'failed lint'],[[['test'],['test:pass']],'ready'],[[[],['test:fail']],'ready']],
        expression:`releaseGate(['lint', 'test'], ['lint:pass'])`,checkpointExpression:`releaseGate(['lint', 'test'], ['lint:pass', 'test:fail'])`,checkpointOutput:'failed test',
        checkpointTask:'Block a release when the test job reports fail, despite passing lint.',
        options:['ready','failed lint','missing test'],ask:'Lint passed and there is no test report. What should the gate print?',answer:2,
        hints:['Convert reports to a dictionary before checking required names.','Check for a missing report before checking whether its status equals pass.'],
        recall:'Why should required checks be separate from the reports?',reply:'The list of reports can omit a check that the pipeline still requires.'
      },
      {
        id:'slow-stage',title:'Find the slow span in a trace',
        intro:'A job emits spans with start and end times from a shared monotonic clock. Compare elapsed time for each span. A large end timestamp alone says when the span finished, which can be misleading. This exercise assumes valid start/end pairs from one job.',
        rule:'Compare end minus start, preserving the first stage on ties.',
        trap:'Taking the largest end time mistakes a late start for a long duration.',
        see:'Step through the loop and inspect elapsed and longest for each span.',
        params:[{name:'names',type:'string[]'},{name:'starts',type:'integer[]'},{name:'ends',type:'integer[]'}],returns:'string',
        code:`def slowStage(names, starts, ends):
    winner = ''
    longest = -1
    for name, start, end in zip(names, starts, ends):
        elapsed = end - start
        if elapsed > longest:
            winner, longest = name, elapsed
    return winner`,
        starter:`def slowStage(names, starts, ends):
    return names[-1] if names else ''`,functionName:'slowStage',
        task:'Return the stage with the largest duration. With ties keep the earliest listed stage. Return an empty string for empty input; the three lists have equal lengths.',
        cases:[[[['db','encode'],[0,9],[8,11]],'db'],[[['a','b'],[0,2],[2,4]],'a'],[[[],[],[]],''],[[['queue','write'],[0,2],[2,10]],'write']],
        expression:`slowStage(['db', 'encode'], [0, 9], [8, 11])`,checkpointExpression:`slowStage(['queue', 'db', 'reply'], [0, 3, 10], [3, 9, 11])`,checkpointOutput:'db',
        checkpointTask:'Identify the span with the longest elapsed time for the three-stage job.',
        options:['db','encode','Both take the same time'],ask:'db spans 0–8 and encode spans 9–11. Which is slower?',answer:0,
        hints:['Use zip to visit each span’s name, start, and end together.','Update the winner only for a strictly longer duration.'],
        recall:'Why use a monotonic clock for duration?',reply:'It keeps moving forward even if the system’s calendar clock is adjusted.'
      }
    ]
  },
  {
    title: 'Capstone · Recover a job delivery',
    summary: 'Join admission, retries, and acknowledgment in one small state machine.',
    goal: 'Show that a repeated delivery can reach completion once and that later events preserve that result.',
    labs: [{
      id:'recover-delivery',title:'Build a repeat-safe job receipt',
      intro:'A job receipt records completed work. An accepted job can fail and be delivered again. Once a worker completes it, subsequent duplicate deliveries leave the recorded result alone. Trace an event stream with two jobs so you can tell duplicate delivery apart from a different job becoming ready.',
      rule:'Record completion only after the job has been accepted, and treat the completed state as final.',
      trap:'Resetting the state on every delivery can run completed work a second time. A completion for an unknown job is also invalid evidence.',
      see:'Jump to the second delivery for the same ID. Inspect the receipt map before and after the branch.',
      params:[{name:'events',type:'string[]'}],returns:'string[]',
      code:`def completedReceipts(events):
    state = {}
    completed = []
    for event in events:
        action, job_id = event.split(':', 1)
        if action == 'deliver':
            state.setdefault(job_id, 'pending')
        elif action == 'complete' and state.get(job_id) == 'pending':
            state[job_id] = 'done'
            completed.append(job_id)
    return completed`,
      starter:`def completedReceipts(events):
    return [event.split(':', 1)[1] for event in events if event.startswith('complete:')]`,functionName:'completedReceipts',
      task:'Return IDs in first valid completion order. A completion is valid after a delivery. Repeated deliveries and duplicate completions leave a completed job’s receipt unchanged. Failed events leave the job eligible for retry.',
      cases:[[['deliver:a','failed:a','deliver:a','complete:a','complete:a'],['a']],[['complete:x'],[]],[['deliver:a','deliver:b','complete:b','complete:a'],['b','a']],[['deliver:a','complete:a','deliver:a','complete:a'],['a']]],
      expression:`completedReceipts(['deliver:a', 'failed:a', 'deliver:a', 'complete:a', 'complete:a'])`,
      checkpointExpression:`completedReceipts(['deliver:a', 'complete:a', 'deliver:a', 'complete:a', 'deliver:b', 'failed:b', 'deliver:b', 'complete:b'])`,checkpointOutput:"['a', 'b']",
      checkpointTask:'Repair the state machine so a stays completed through a repeated delivery and b completes after an earlier failure.',
      options:["['a', 'a']","['a']","[]"],ask:'A fails once, then completes after redelivery. The completion message arrives twice. Which receipts are stored?',answer:1,
      hints:['Store a state per ID. On delivery, initialize an absent ID as pending.','Append to completed only when the previous state was pending, then mark it done.'],
      recall:'How would you keep completion through a worker restart?',reply:'Persist the job state and the corresponding receipt together in durable storage, using a transaction or a repeat-safe receipt operation.'
    }]
  }
];

function testsFor(lab) {
  return lab.cases.map((entry, index) => {
    const [input, expected] = entry;
    return {args: lab.params.length === 1 ? [input] : input, expected, hidden: index >= 2};
  });
}

function lessonFor(lab, index) {
  const sample = lab.code + '\n\nprint(' + lab.expression + ')';
  const check = '\n\nprint(' + lab.checkpointExpression + ')';
  return {
    ...dive({
      id: 'backend-' + lab.id, number: index + 1, title: lab.title, summary: lab.intro,
      level: 'intermediate', minutes: 30, tags: ['Python', 'Backend', 'Execution trace'],
      objectives: [lab.rule, 'Predict the visible result for a concrete input.', lab.checkpointTask],
      body: [p(lab.intro), quiz(lab.ask, lab.options, lab.answer, lab.rule),
        py(sample, 'Trace this example after making your prediction.'),
        note('Experiment', 'Open the example in the editor and change one input. Predict which branch or value changes, then run it.')],
      rule: {title: lab.title, text: lab.rule}, trap: {title: 'Common failure', text: lab.trap},
      see: {title: 'Follow the evidence', text: lab.see},
      recall: [{prompt: lab.recall, answer: lab.reply}],
      ladder: ['Predict the output and inspect the trace.', 'Run the checkpoint with the changed input.', 'Use the graded exercise to check edge cases.'],
      plan: ['Read and predict first.', 'Trace the example and explain what changed.', 'Repair the checkpoint and test your implementation.'],
      checkpoint: {prompt: lab.checkpointTask, starter: lab.starter + check, solution: lab.code + check,
        expect: {kind:'output', value:lab.checkpointOutput}, hints:lab.hints},
      problem: 'backend-practice-' + lab.id
    }),
    conceptIds: ['backend-skill-' + lab.id]
  };
}

const labs = stages.flatMap(stage => stage.labs);
function practiceFor(lab) {
  const tests = testsFor(lab);
  return authoredProblem({
    id: 'backend-practice-' + lab.id, language:'python', title:lab.title, statement:lab.task,
    difficulty:'Easy', functionName:lab.functionName, params:lab.params, returns:{type:lab.returns},
    tags:['Python','Backend'], starter:lab.starter, solution:lab.code, hints:lab.hints, explanation:lab.rule,
    examples: tests.filter(test => !test.hidden).map(({args, expected}) => ({
      input: lab.params.map(({name}, index) => `${name} = ${JSON.stringify(args[index])}`).join(', '),
      output: JSON.stringify(expected)
    })),
    tests
  });
}

export const backendLabPack = defineContentPack({
  id: 'backend-service-labs',
  title: 'Backend Service Lab',
  description: 'Follow a job from the first queue through retries, authorization, release checks, and traces.',
  concepts: stages.flatMap(({labs}, stage) => labs.map(lab => ({
    id: 'backend-skill-' + lab.id, title: lab.title, summary: lab.rule,
    stage, languageNeutral: true, misconceptions: [lab.trap]
  }))),
  tutorials: labs.map(lessonFor),
  problems: labs.map(practiceFor),
  paths:[{
    id:'backend-service-labs', title:'Backend Service Lab',
    summary:'Trace a job queue, request lifecycle, and release checks in ten runnable Python labs.',
    language:'python', level:'intermediate', notesFirst:true, catalog:true,
    capstone:'Use the lessons to design a job service and document a successful run, a retry, and an authorization denial.',
    stages: stages.map(({title, summary, goal, labs}) => ({
      title, summary, goal, tutorials: labs.map(lab => 'backend-' + lab.id),
      problems: labs.map(lab => 'backend-practice-' + lab.id)
    }))
  }]
});

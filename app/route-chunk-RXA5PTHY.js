import"./route-chunk-UGI44BVU.js";var n=[{name:"String.length",description:"Counts UTF-16 code units, not Unicode code points.",example:'"hello".length() // 5',insert:'class Main { public static void main(String[] args){System.out.println("hello".length());} }'},{name:"String.charAt",description:"Returns the char at an index. Indexes run from 0 to length() - 1.",example:'"hello".charAt(1) // e',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println("hello".charAt(1));
    }
}`},{name:"String.equals",description:"Compares string contents. Use equals, not ==, for text.",example:'"hello".equals("hello") // true',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println("hello".equals("hello"));
    }
}`},{name:"String.toUpperCase",description:"Returns a copy with letters converted to uppercase.",example:'"hello".toUpperCase() // HELLO',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println("hello".toUpperCase());
    }
}`},{name:"List.add",description:"Appends an element to an ArrayList and returns true.",example:'items.add("third");',insert:`import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<String> items = new ArrayList<>();
        items.add("first");
        System.out.println(items);
    }
}`},{name:"Map.put",description:"Associates a key with a value and returns the previous value, or null.",example:'counts.put("a", 1);',insert:`import java.util.HashMap;
import java.util.Map;

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> counts = new HashMap<>();
        counts.put("a", 1);
        System.out.println(counts.get("a"));
    }
}`},{name:"Integer.parseInt",static:!0,description:"Parses a decimal string into an int and throws NumberFormatException when it is not numeric.",example:'Integer.parseInt("42") // 42',insert:`public class Main {
    public static void main(String[] args) {
        System.out.println(Integer.parseInt("42"));
    }
}`},{name:"StringBuilder.append",description:"Appends text to a mutable buffer and returns the same builder for chaining.",example:'new StringBuilder("hi").append("!").toString();',insert:`public class Main {
    public static void main(String[] args) {
        StringBuilder text = new StringBuilder();
        text.append("hello").append(" world");
        System.out.println(text);
    }
}`}];export{n as docs};

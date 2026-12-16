import"./route-chunk-UGI44BVU.js";var n=[{name:"CppString#size",description:"Returns the number of characters in the string.",example:`std::string word = "hello";
word.size(); // 5`,insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.size();
}`},{name:"CppString#substr",description:"Returns a substring starting at a specified position.",example:`std::string word = "hello";
word.substr(1, 3); // "ell"`,insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.substr(1, 3);
}`},{name:"CppVector#push_back",description:"Adds an element to the end of a vector.",example:`std::vector<int> items{1, 2};
items.push_back(3);`,insert:`#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{1, 2};
    items.push_back(3);
    std::cout << items.size();
}`},{name:"CppString#find",description:"Returns the index of the first occurrence, or std::string::npos when absent.",example:'word.find("ll") // 2',insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.find("ll");
}`},{name:"CppVector#at",description:"Returns a reference to an element with bounds checking; it throws std::out_of_range when the index is invalid.",example:"items.at(0)",insert:`#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{4, 8};
    std::cout << items.at(0);
}`},{name:"std#sort",description:"Sorts a range in place. The default comparison is operator<.",example:"std::sort(items.begin(), items.end());",insert:`#include <algorithm>
#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{3, 1, 2};
    std::sort(items.begin(), items.end());
    for (int item : items) std::cout << item << " ";
}`},{name:"CppMap#insert",description:"Inserts a key-value pair if the key is not already present.",example:'counts.insert({"a", 1});',insert:`#include <iostream>
#include <map>
int main() {
    std::map<std::string, int> counts;
    counts.insert({"a", 1});
    std::cout << counts["a"];
}`},{name:"CppString#c_str",description:"Returns a null-terminated C string pointer valid while the std::string is unchanged.",example:"word.c_str()",insert:`#include <iostream>
#include <string>
int main() {
    std::string word = "hello";
    std::cout << word.c_str();
}`},{name:"CppVector#clear",description:"Removes every element from the vector, leaving a size of zero.",example:"items.clear();",insert:`#include <iostream>
#include <vector>
int main() {
    std::vector<int> items{1, 2};
    items.clear();
    std::cout << items.size();
}`}];export{n as docs};

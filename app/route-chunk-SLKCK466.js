import"./route-chunk-UGI44BVU.js";var n=[{name:"strlen",description:"Counts bytes before the null terminator. The count excludes the terminator itself.",example:'strlen("hello") // 5',insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    printf("%zu\\n", strlen(word));
    return 0;
}`},{name:"strcpy",description:"Copies a string, including its null terminator, into a destination buffer that must be large enough.",example:`char dest[32];
strcpy(dest, "hello");`,insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char dest[32];
    strcpy(dest, "hello");
    printf("%s\\n", dest);
    return 0;
}`},{name:"strcmp",description:"Compares two strings byte by byte and returns 0 when they are equal.",example:'strcmp("apple", "apple") // 0',insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    if (strcmp(word, "hello") == 0) printf("match\\n");
    return 0;
}`},{name:"strcat",description:"Appends one string to another; the destination needs room for both strings and the terminator.",example:`char dest[32] = "hello";
strcat(dest, " world");`,insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char dest[32] = "hello";
    strcat(dest, " world");
    printf("%s\\n", dest);
    return 0;
}`},{name:"memcpy",description:"Copies a fixed number of bytes. The source and destination must not overlap; use memmove for overlap.",example:"memcpy(dest, source, n);",insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    char copy[32];
    memcpy(copy, word, strlen(word) + 1);
    printf("%s\\n", copy);
    return 0;
}`},{name:"printf",description:"Writes formatted text to standard output.",example:'printf("%d\\n", 42);',insert:`#include <stdio.h>
#include <string.h>

int main(void) {
    char word[] = "hello";
    printf("%s has %zu bytes\\n", word, strlen(word));
    return 0;
}`},{name:"malloc",description:"Allocates a block of bytes on the heap. Check for NULL and free the block when finished.",example:"char *copy = malloc(strlen(word) + 1);",insert:`#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    const char *word = "hello";
    char *copy = malloc(strlen(word) + 1);
    if (copy) { strcpy(copy, word); puts(copy); free(copy); }
    return 0;
}`},{name:"qsort",description:"Sorts an array in place using a comparison function that returns negative, zero or positive.",example:"qsort(values, count, sizeof(values[0]), compare);",insert:`#include <stdio.h>
#include <stdlib.h>

int compare(const void *a, const void *b) {
    return (*(int *)a > *(int *)b) - (*(int *)a < *(int *)b);
}

int main(void) {
    int values[] = {3, 1, 2};
    qsort(values, 3, sizeof(values[0]), compare);
    for (int i = 0; i < 3; i++) printf("%d ", values[i]);
    printf("\\n");
    return 0;
}`}];export{n as docs};

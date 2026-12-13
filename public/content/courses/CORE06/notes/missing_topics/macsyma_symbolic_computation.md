# Macsyma: The Symbolic-Computation Case Study

The CS607 case-study block (GPS, Eliza, Student, Macsyma) covers four early AI programs that share one design question: how much *domain knowledge* can be pushed into a program rather than into the search procedure. The handout covers GPS, Eliza and Student but omits Macsyma entirely, and with it the branch of AI that became computer algebra.

## Definition and problem solved

MACSYMA ("Project MAC's SYmbolic MAnipulator") was built at MIT from the 1960s to the 1980s as a repository of automated non-numeric mathematical operations — factorization, integration, simplification — meant to free mathematicians, physicists and engineers from the drudgery of manual symbolic work ([Dick, *BJHS Themes*](https://www.cambridge.org/core/journals/bjhs-themes/article/coded-conduct-making-macsyma-users-and-the-automation-of-mathematics/19936AF1E826C13BA410EFDB704026DF)). Its developers intended to free users from mundane mathematical labour, but only on the condition that users adapt their problem solving to a highly disciplined, relatively inflexible automated assistant. By the 1970s it was one of the most popular nodes on ARPANET, with thousands of users nationwide ([Dick](https://www.cambridge.org/core/journals/bjhs-themes/article/coded-conduct-making-macsyma-users-and-the-automation-of-mathematics/19936AF1E826C13BA410EFDB704026DF)).

The problem it solves is *exactness*. Numerical evaluation of an integral gives a float; symbolic manipulation returns a closed form. Symbolic differentiation was "one of the motivating examples behind the development of a computer language for symbol manipulation" and "marked the beginning of the line of research that led to the development of powerful systems for symbolic mathematical work" ([SICP §2.3.2, MIT Press](https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-16.html)).

## Mechanics

**Representation.** Expressions are data, not text: `ax + b` becomes the prefix list `(+ (* a x) b)`. Predicates (`variable?`, `sum?`, `product?`), selectors (`addend`, `multiplier`) and constructors (`make-sum`, `make-product`) isolate the algorithm from the representation ([SICP §2.3.2](https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-16.html)).

**Rewrite rules.** The core is a table of reduction rules applied by pattern matching on the operator tag. Two rules are recursive — to differentiate a sum you first differentiate the addend and augend and then sum them; "decomposing into smaller and smaller pieces will eventually produce pieces that are either constants or variables, whose derivatives will be either 0 or 1." Termination is guaranteed because every rule strictly reduces the structural depth of the expression tree, so the recursion is well-founded ([SICP §2.3.2](https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-16.html)).

**Simplification layer.** Rule application alone returns correct but unsimplified results: `deriv '(* x y) 'x` yields `(+ (* x 0) (* 1 y))`, not `y`. The fix is architectural — the rules stay untouched and the *constructors* absorb the identities `x·0 = 0`, `1·y = y`, `0+y = y` — which "reduces answers to simplest form" without changing `deriv` at all ([SICP §2.3.2](https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-16.html)).

## Minimal worked example

```scheme
(define (deriv exp var)
  (cond ((number? exp) 0)
        ((variable? exp) (if (same-variable? exp var) 1 0))
        ((sum? exp)
         (make-sum (deriv (addend exp) var)
                   (deriv (augend exp) var)))
        ((product? exp)
         (make-sum
           (make-product (multiplier exp) (deriv (multiplicand exp) var))
           (make-product (deriv (multiplier exp) var) (multiplicand exp))))
        (else (error "unknown expression type -- DERIV" exp))))

(deriv '(* x y) 'x)   ;=> y   (after simplification in make-product)
```

This is the same architecture Macsyma scales up: rule table + pattern matcher + canonicalising simplifier, plus large domain-specific packages.

## Common pitfalls

- **No canonical form.** "A form that may be simplest for one purpose may not be for another," so simplification is ill-posed in general ([SICP §2.3.2](https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-16.html)). Treating "simplify" as a single well-defined operation is the classic design error.
- **Usability, not power, was the bottleneck.** Dick's study shows that MACSYMA users did not come "ready-made": MIT rewrote a roughly 300-page reference manual every few months, issued a separate primer, and spent years teaching users to translate informal mathematical practice into forms a computer could automate ([Dick](https://www.cambridge.org/core/journals/bjhs-themes/article/coded-conduct-making-macsyma-users-and-the-automation-of-mathematics/19936AF1E826C13BA410EFDB704026DF)). MACSYMA could prove so difficult that conference papers were written just to catalogue the difficulties. The lesson for AI engineering is that inferential capability and interface design are separate problems.
- **Treating the commercial product as the lineage.** after MIT privatized MACSYMA in the 1980s, the surviving free lineage was DOE-Macsyma, maintained by William Schelter from 1982 until 2001 and released under the GPL in 1998; its descendant Maxima remains the GPL computer-algebra system available today ([Dick](https://www.cambridge.org/core/journals/bjhs-themes/article/coded-conduct-making-macsyma-users-and-the-automation-of-mathematics/19936AF1E826C13BA410EFDB704026DF)). If you want to *run* a Macsyma descendant today, use the GNU Maxima distribution — not the closed commercial line.

## Sources

- Stephanie A. Dick, "Coded conduct: making MACSYMA users and the automation of mathematics", *BJHS Themes* 5 (2020), Cambridge University Press — https://www.cambridge.org/core/journals/bjhs-themes/article/coded-conduct-making-macsyma-users-and-the-automation-of-mathematics/19936AF1E826C13BA410EFDB704026DF
- Maxima, free computer-algebra descendant of DOE-Macsyma (project site) — https://maxima.st/
- Abelson & Sussman, *Structure and Interpretation of Computer Programs*, §2.3 "Symbolic Data" (MIT Press) — https://mitp-content-server.mit.edu/books/content/sectbyfn/books_pres_0/6515/sicp.zip/full-text/book/book-Z-H-16.html
- MIT OpenCourseWare 6.001, video lecture "3B: Symbolic Differentiation; Quotation" — https://ocw.mit.edu/courses/6-001-structure-and-interpretation-of-computer-programs-spring-2005/video_galleries/video-lectures/

<?xml version="1.0" encoding="UTF-8"?>
<!--
Cleans up a section of an ArXiv paper's HTML (LaTeXML output) for a LinkedDataHub XHTML block.

LinkedDataHub 6 styles an XHTML block's content by element (ldh.css: tables, images, lists in an
ldh:XHTML body), not by classes, so a block carries plain semantic HTML. LaTeXML's markup instead
relies on arXiv's stylesheet, and is rewritten where that matters:

- Inline CSS goes from XHTML and MathML elements. Its ltx custom properties do nothing without arXiv's
  stylesheet, and its \resizebox boxes, pinned to the scaled height around a transform only that
  stylesheet applies, let a full-size table overflow onto the text after it. Sizes, paddings and
  fonts fall back to LinkedDataHub's. SVG keeps its styles, where a TikZ picture's stroke and fill live.
- visibility:hidden (\phantom) becomes the hidden attribute.
- A section's id (or a theorem's, a definition's...) moves to its heading: LinkedDataHub gives a heading with an id the pilcrow that links
  to it (default.xsl, ldh:HeadingAnchor), and LaTeXML ids the <section> instead. The fragment stays the
  same, so links to #S1 still land on the section, and the pilcrow copies the block's own URI.
- A list whose items carry LaTeXML's own labels (<span class="ltx_tag">), which arXiv's stylesheet
  shows instead of the browser's markers:
  - bullets in a <ul>: the labels go, the browser's bullets stay;
  - 1., 2., ... in order in an <ol>: the labels go, the browser numbers it (from @start);
  - [1], [2], ... in order, a numeric bibliography: an <ol> likewise, even where LaTeXML wrote a <ul>;
  - any other labels, (a), an author-year bibliography: HTML has no list without markers except
    by CSS, so the list and its items become <xsl:element name="div" namespace="http://www.w3.org/1999/xhtml">s, each label inline at the start of its item.

XSLT 1.0, as lxml (libxslt) runs it. Figure URLs are resolved and rewritten by the caller: XSLT 1.0 has
no resolve-uri(), and lxml passes no node-set parameters.
-->
<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns:xhtml="http://www.w3.org/1999/xhtml"
    xmlns:m="http://www.w3.org/1998/Math/MathML"
    exclude-result-prefixes="xhtml m">

    <xsl:variable name="upper" select="'ABCDEFGHIJKLMNOPQRSTUVWXYZ'"/>
    <xsl:variable name="lower" select="'abcdefghijklmnopqrstuvwxyz'"/>
    <!-- the glyphs LaTeXML labels itemize items with -->
    <xsl:variable name="bullets" select="'|•|∙|◦|▪|‣|–|—|-|∗|*|⋅|·|'"/>

    <xsl:template match="@* | node()">
        <xsl:copy>
            <xsl:apply-templates select="@* | node()"/>
        </xsl:copy>
    </xsl:template>

    <!-- inline CSS: dropped, except that what visibility:hidden hides stays hidden -->
    <xsl:template match="xhtml:*/@style | m:*/@style">
        <!-- ";a:b;c:d;", whitespace dropped and lower-cased, so contains() matches a whole declaration -->
        <xsl:variable name="declarations" select="concat(';', translate(translate(., ' &#9;&#10;&#13;', ''), $upper, $lower), ';')"/>
        <xsl:if test="parent::xhtml:* and contains($declarations, ';visibility:hidden;')">
            <xsl:attribute name="hidden">hidden</xsl:attribute>
        </xsl:if>
    </xsl:template>

    <!-- a section, or a theorem, definition, acknowledgements... headed by a heading: its id goes to the
         heading, for LinkedDataHub's pilcrow anchor -->
    <xsl:template match="xhtml:*[self::xhtml:section or self::xhtml:div][@id][xhtml:*[1][self::xhtml:h1 or self::xhtml:h2 or self::xhtml:h3 or self::xhtml:h4 or self::xhtml:h5 or self::xhtml:h6][not(@id)]]">
        <xsl:copy>
            <xsl:apply-templates select="@*[not(local-name() = 'id' and namespace-uri() = '')]"/>
            <xsl:apply-templates select="node()" mode="section-heading"/>
        </xsl:copy>
    </xsl:template>

    <xsl:template match="node()" mode="section-heading">
        <xsl:choose>
            <xsl:when test="count(. | ../xhtml:*[1]) = 1">
                <xsl:copy>
                    <xsl:attribute name="id"><xsl:value-of select="../@id"/></xsl:attribute>
                    <xsl:apply-templates select="@* | node()"/>
                </xsl:copy>
            </xsl:when>
            <xsl:otherwise>
                <xsl:apply-templates select="."/>
            </xsl:otherwise>
        </xsl:choose>
    </xsl:template>

    <!-- a list every item of which starts with LaTeXML's label -->
    <xsl:template match="xhtml:ul[xhtml:li][not(xhtml:li[not(xhtml:*[1][contains(concat(' ', normalize-space(@class), ' '), ' ltx_tag ')])])]
                       | xhtml:ol[xhtml:li][not(xhtml:li[not(xhtml:*[1][contains(concat(' ', normalize-space(@class), ' '), ' ltx_tag ')])])]">
        <xsl:variable name="start" select="number(substring-before(normalize-space(xhtml:li[1]/xhtml:*[1]), '.'))"/>
        <xsl:variable name="bracketed" select="number(substring-before(substring-after(normalize-space(xhtml:li[1]/xhtml:*[1]), '['), ']'))"/>
        <xsl:choose>
            <!-- bullets, which the browser draws -->
            <xsl:when test="self::xhtml:ul and not(xhtml:li[not(contains($bullets, concat('|', normalize-space(xhtml:*[1]), '|')))])">
                <xsl:copy>
                    <xsl:apply-templates select="@*"/>
                    <xsl:apply-templates select="node()" mode="unlabelled"/>
                </xsl:copy>
            </xsl:when>
            <!-- 1., 2., ... in order, which the browser numbers -->
            <xsl:when test="self::xhtml:ol and $start = $start and not(xhtml:li[normalize-space(xhtml:*[1]) != concat(count(preceding-sibling::xhtml:li) + $start, '.')])">
                <xsl:copy>
                    <xsl:apply-templates select="@*"/>
                    <xsl:if test="$start != 1">
                        <xsl:attribute name="start"><xsl:value-of select="$start"/></xsl:attribute>
                    </xsl:if>
                    <xsl:apply-templates select="node()" mode="unlabelled"/>
                </xsl:copy>
            </xsl:when>
            <!-- [1], [2], ... in order, a numeric bibliography, whatever LaTeXML wrapped it in: an ordered list, which
                 the browser numbers 1., 2., ... -->
            <xsl:when test="$bracketed = $bracketed and not(xhtml:li[normalize-space(xhtml:*[1]) != concat('[', count(preceding-sibling::xhtml:li) + $bracketed, ']')])">
                <xsl:element name="ol" namespace="http://www.w3.org/1999/xhtml">
                    <xsl:apply-templates select="@*"/>
                    <xsl:if test="$bracketed != 1">
                        <xsl:attribute name="start"><xsl:value-of select="$bracketed"/></xsl:attribute>
                    </xsl:if>
                    <xsl:apply-templates select="node()" mode="unlabelled"/>
                </xsl:element>
            </xsl:when>
            <!-- other labels, which only the item itself can show -->
            <xsl:otherwise>
                <xsl:element name="div" namespace="http://www.w3.org/1999/xhtml">
                    <xsl:apply-templates select="@*"/>
                    <xsl:apply-templates select="node()" mode="labelled"/>
                </xsl:element>
            </xsl:otherwise>
        </xsl:choose>
    </xsl:template>

    <!-- an item of a list the browser marks: without its label -->
    <xsl:template match="xhtml:li" mode="unlabelled">
        <xsl:copy>
            <xsl:apply-templates select="@*"/>
            <xsl:apply-templates select="node()[not(count(. | ../xhtml:*[1]) = 1)]"/>
        </xsl:copy>
    </xsl:template>

    <!-- an item that shows its own label: a <xsl:element name="div" namespace="http://www.w3.org/1999/xhtml">, the label inline at the start of its first paragraph -->
    <xsl:template match="xhtml:li" mode="labelled">
        <xsl:variable name="label" select="xhtml:*[1]"/>
        <xsl:variable name="para" select="xhtml:*[2][self::xhtml:div][xhtml:*[1][self::xhtml:p]]"/>
        <xsl:element name="div" namespace="http://www.w3.org/1999/xhtml">
            <xsl:apply-templates select="@*"/>
            <xsl:choose>
                <xsl:when test="$para">
                    <xsl:apply-templates select="node()[not(count(. | $label) = 1)]" mode="first-para">
                        <xsl:with-param name="label" select="$label"/>
                        <xsl:with-param name="para" select="$para"/>
                    </xsl:apply-templates>
                </xsl:when>
                <xsl:otherwise>
                    <xsl:apply-templates select="node()"/>
                </xsl:otherwise>
            </xsl:choose>
        </xsl:element>
    </xsl:template>

    <xsl:template match="node()" mode="first-para">
        <xsl:param name="label"/>
        <xsl:param name="para"/>
        <xsl:choose>
            <xsl:when test="count(. | $para) = 1">
                <xsl:copy>
                    <xsl:apply-templates select="@*"/>
                    <xsl:for-each select="node()">
                        <xsl:choose>
                            <xsl:when test="count(. | ../xhtml:*[1]) = 1">
                                <xsl:copy>
                                    <xsl:apply-templates select="@*"/>
                                    <xsl:apply-templates select="$label"/>
                                    <xsl:text> </xsl:text>
                                    <xsl:apply-templates select="node()"/>
                                </xsl:copy>
                            </xsl:when>
                            <xsl:otherwise>
                                <xsl:apply-templates select="."/>
                            </xsl:otherwise>
                        </xsl:choose>
                    </xsl:for-each>
                </xsl:copy>
            </xsl:when>
            <xsl:otherwise>
                <xsl:apply-templates select="."/>
            </xsl:otherwise>
        </xsl:choose>
    </xsl:template>

    <!-- XSLT 1.0 names one mode per template -->
    <xsl:template match="node()" mode="unlabelled">
        <xsl:apply-templates select="."/>
    </xsl:template>

    <xsl:template match="node()" mode="labelled">
        <xsl:apply-templates select="."/>
    </xsl:template>

</xsl:stylesheet>
